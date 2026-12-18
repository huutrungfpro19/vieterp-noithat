'use client';
// ERP-ST • Centralized Store (React Context + Reducer) dùng chung cho cả 6 màn hình Smart MES
import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react';
import { SEED_MES_STATE } from '../data/seedProduction';
import { loadMesState, saveMesState } from '../services/productionApi';
import type {
  BomHeader,
  MesState,
  OrderGoodsLine,
  OrderPriority,
  OrderType,
  ProductionOrder,
  PurchaseRequest,
  ShopfloorLog,
} from '../types/production';

export function bomTotals(bom: BomHeader, qty: number) {
  const materialCost = bom.materials.reduce(
    (s, m) => s + m.qtyPerUnit * (1 + m.wastePercent / 100) * qty * m.unitCost,
    0,
  );
  const laborHours = bom.laborNormHours * qty;
  const laborCost = laborHours * bom.laborRatePerHour;
  const shortages = bom.materials
    .map((m) => {
      const needed = Math.round(m.qtyPerUnit * (1 + m.wastePercent / 100) * qty * 100) / 100;
      const missing = Math.max(0, Math.round((needed - m.currentStock) * 100) / 100);
      return { ...m, needed, missing };
    })
    .filter((m) => m.missing > 0);
  return { materialCost, laborHours, laborCost, totalCost: materialCost + laborCost, shortages };
}

type Action =
  | { type: 'HYDRATE'; state: MesState }
  | { type: 'CREATE_ORDER'; payload: { projectName: string; orderType: OrderType; bomId: string; qtyPlanned: number; dueDate: string; priority: OrderPriority } }
  | { type: 'ADVANCE_STAGE'; orderId: string }
  | { type: 'AUTO_BALANCE' }
  | { type: 'SIMULATE_OVERLOAD' }
  | { type: 'CREATE_PR'; payload: { materialCode: string; materialName: string; qtyRequested: number; unit: string; sourceOrderId?: string } }
  | { type: 'LOG_SHOPFLOOR'; payload: { orderId: string; stageId: string; qtyOk: number; qtyNg: number; defectReason: string } }
  | { type: 'WAREHOUSE_GOODS'; orderId: string; lineId: string }
  | { type: 'ADD_GOODS_LINE'; orderId: string; line: Omit<OrderGoodsLine, 'id'> }
  | { type: 'DELETE_ORDER'; orderId: string }
  | { type: 'MOVE_ORDER_STAGE'; orderId: string; targetStageId: string };

const uid = (p: string) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

function reducer(state: MesState, action: Action): MesState {
  switch (action.type) {
    case 'HYDRATE':
      return action.state;

    case 'CREATE_ORDER': {
      const bom = state.boms.find((b) => b.id === action.payload.bomId) ?? state.boms[0];
      const maxNum = state.orders
        .map((o) => Number(o.orderCode.split('-').pop()) || 0)
        .reduce((a, b) => Math.max(a, b), 0);
      const orderCode = `LSX-2026-${String(maxNum + 1).padStart(3, '0')}`;
      const mrp = bom ? bomTotals(bom, action.payload.qtyPlanned) : { shortages: [], totalCost: 0 };
      const firstStageId = bom?.routingStages[0] ?? state.stages[0].id;
      const hoursMap: Record<string, number> = {};
      const progMap: Record<string, number> = {};
      state.stages.forEach((s) => {
        hoursMap[s.id] = bom?.routingStages.includes(s.id) ? Math.max(2, Math.round(action.payload.qtyPlanned * 0.35)) : 0;
        progMap[s.id] = 0;
      });
      const newOrder: ProductionOrder = {
        id: uid('ord'),
        orderCode,
        projectName: action.payload.projectName,
        orderType: action.payload.orderType,
        bomId: bom?.id ?? '',
        productName: bom?.productName ?? '',
        qtyPlanned: action.payload.qtyPlanned,
        qtyCompleted: 0,
        qtyNg: 0,
        currentStageId: firstStageId,
        priority: action.payload.priority,
        dueDate: action.payload.dueDate,
        materialStatus: mrp.shortages.length > 0 ? 'SHORTAGE' : 'ENOUGH',
        hoursRemainingByStage: hoursMap,
        stageProgressMap: progMap,
        actualCost: Math.round(mrp.totalCost),
        goodsLines: [
          {
            id: uid('gl'),
            itemCode: bom?.code.replace('BOM-', 'TP-') ?? orderCode,
            itemName: bom?.productName ?? action.payload.projectName,
            unit: bom?.unit ?? 'bộ',
            qtyPlanned: action.payload.qtyPlanned,
            qtyProduced: 0,
            qtyNg: 0,
            qtyWarehoused: 0,
            binLocation: 'PACK-01',
          },
        ],
      };
      return { ...state, orders: [newOrder, ...state.orders] };
    }

    case 'ADVANCE_STAGE': {
      return {
        ...state,
        orders: state.orders.map((o) => {
          if (o.id !== action.orderId) return o;
          const idx = state.stages.findIndex((s) => s.id === o.currentStageId);
          if (idx < 0 || idx >= state.stages.length - 1) return o;
          const nextStage = state.stages[idx + 1];
          return {
            ...o,
            currentStageId: nextStage.id,
            stageProgressMap: { ...o.stageProgressMap, [o.currentStageId]: o.qtyPlanned },
            hoursRemainingByStage: { ...o.hoursRemainingByStage, [o.currentStageId]: 0 },
          };
        }),
      };
    }

    case 'AUTO_BALANCE': {
      // Tăng công suất ca phụ / ghép Nesting để đưa toàn bộ 6 tổ về < 95%
      const nextOrders = state.orders.map((o) => {
        const nextHours: Record<string, number> = { ...o.hoursRemainingByStage };
        for (const stg of state.stages) {
          const totalLoad = state.orders.reduce((s, ord) => s + (ord.hoursRemainingByStage[stg.id] ?? 0), 0);
          if (totalLoad > stg.dailyCapacityHours * 0.9) {
            const factor = (stg.dailyCapacityHours * 0.85) / Math.max(totalLoad, 1);
            nextHours[stg.id] = Math.round((nextHours[stg.id] ?? 0) * factor * 10) / 10;
          }
        }
        return { ...o, hoursRemainingByStage: nextHours };
      });
      return { ...state, orders: nextOrders };
    }

    case 'SIMULATE_OVERLOAD': {
      return {
        ...state,
        orders: state.orders.map((o, idx) =>
          idx === 0
            ? { ...o, hoursRemainingByStage: { ...o.hoursRemainingByStage, stg_2: 14, stg_3: 18 } }
            : idx === 1
              ? { ...o, hoursRemainingByStage: { ...o.hoursRemainingByStage, stg_3: 12 } }
              : o,
        ),
      };
    }

    case 'CREATE_PR': {
      const prCode = `PR-2026-${String(state.purchaseRequests.length + 1).padStart(3, '0')}`;
      const pr: PurchaseRequest = {
        id: uid('pr'),
        prCode,
        materialCode: action.payload.materialCode,
        materialName: action.payload.materialName,
        qtyRequested: action.payload.qtyRequested,
        unit: action.payload.unit,
        sourceOrderId: action.payload.sourceOrderId,
        status: 'PENDING',
        createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      };
      return {
        ...state,
        purchaseRequests: [pr, ...state.purchaseRequests],
        orders: state.orders.map((o) =>
          o.materialStatus === 'SHORTAGE' ? { ...o, materialStatus: 'PR_CREATED' } : o,
        ),
      };
    }

    case 'LOG_SHOPFLOOR': {
      const ord = state.orders.find((o) => o.id === action.payload.orderId);
      const stg = state.stages.find((s) => s.id === action.payload.stageId);
      if (!ord || !stg) return state;

      const ts = new Date().toTimeString().slice(0, 5);
      const log: ShopfloorLog = {
        id: uid('log'),
        timestamp: `${new Date().toISOString().slice(0, 10)} ${ts}`,
        orderId: ord.id,
        orderCode: ord.orderCode,
        stageId: stg.id,
        stageName: stg.name,
        qtyOk: action.payload.qtyOk,
        qtyNg: action.payload.qtyNg,
        defectReason: action.payload.qtyNg > 0 ? action.payload.defectReason : '',
        operatorTeam: stg.workcenterName,
      };

      const prevAtStage = ord.stageProgressMap[stg.id] ?? 0;
      const nextAtStage = Math.min(ord.qtyPlanned, prevAtStage + action.payload.qtyOk);
      const isLastStage = stg.sequenceOrder === state.stages.length;
      const nextCompleted = isLastStage
        ? Math.min(ord.qtyPlanned, ord.qtyCompleted + action.payload.qtyOk)
        : Math.max(ord.qtyCompleted, stg.sequenceOrder >= 4 ? Math.min(ord.qtyPlanned, ord.qtyCompleted + action.payload.qtyOk) : ord.qtyCompleted);
      const hoursReduced = Math.max(0, (ord.hoursRemainingByStage[stg.id] ?? 0) - action.payload.qtyOk * 0.25);

      return {
        ...state,
        logs: [log, ...state.logs],
        orders: state.orders.map((o) =>
          o.id !== ord.id
            ? o
            : {
                ...o,
                qtyCompleted: nextCompleted,
                qtyNg: o.qtyNg + action.payload.qtyNg,
                stageProgressMap: { ...o.stageProgressMap, [stg.id]: nextAtStage },
                hoursRemainingByStage: { ...o.hoursRemainingByStage, [stg.id]: Math.round(hoursReduced * 10) / 10 },
                goodsLines: o.goodsLines.map((gl, idx) =>
                  idx === 0
                    ? {
                        ...gl,
                        qtyProduced: Math.min(gl.qtyPlanned, gl.qtyProduced + action.payload.qtyOk),
                        qtyNg: gl.qtyNg + action.payload.qtyNg,
                      }
                    : gl,
                ),
              },
        ),
      };
    }

    case 'WAREHOUSE_GOODS': {
      return {
        ...state,
        orders: state.orders.map((o) =>
          o.id !== action.orderId
            ? o
            : {
                ...o,
                goodsLines: o.goodsLines.map((gl) =>
                  gl.id === action.lineId ? { ...gl, qtyWarehoused: gl.qtyProduced } : gl,
                ),
              },
        ),
      };
    }

    case 'ADD_GOODS_LINE': {
      return {
        ...state,
        orders: state.orders.map((o) =>
          o.id !== action.orderId ? o : { ...o, goodsLines: [...o.goodsLines, { ...action.line, id: uid('gl') }] },
        ),
      };
    }

    case 'DELETE_ORDER': {
      return {
        ...state,
        orders: state.orders.filter((o) => o.id !== action.orderId),
        logs: state.logs.filter((l) => l.orderId !== action.orderId),
      };
    }

    case 'MOVE_ORDER_STAGE': {
      const targetIdx = state.stages.findIndex((s) => s.id === action.targetStageId);
      if (targetIdx < 0) return state;
      return {
        ...state,
        orders: state.orders.map((o) => {
          if (o.id !== action.orderId || o.currentStageId === action.targetStageId) return o;
          const nextProgress = { ...o.stageProgressMap };
          state.stages.forEach((st, idx) => {
            if (idx < targetIdx && (nextProgress[st.id] ?? 0) < o.qtyPlanned) {
              nextProgress[st.id] = o.qtyPlanned;
            }
          });
          const nextCompleted =
            targetIdx === state.stages.length - 1 ? o.qtyPlanned : o.qtyCompleted;
          return {
            ...o,
            currentStageId: action.targetStageId,
            stageProgressMap: nextProgress,
            qtyCompleted: nextCompleted,
          };
        }),
      };
    }

    default:
      return state;
  }
}

interface StoreContextValue {
  state: MesState;
  dispatch: React.Dispatch<Action>;
  stageLoads: { stageId: string; plannedHours: number; capacityHours: number; loadPct: number }[];
  overloadedStagesCount: number;
  shortageOrdersCount: number;
  oeePercent: number;
}

const MesContext = createContext<StoreContextValue | null>(null);

export function ProductionProvider({ children }: { children: React.ReactNode }) {
  const [state, rawDispatch] = useReducer(reducer, SEED_MES_STATE);
  const hydratedRef = React.useRef(false);

  useEffect(() => {
    loadMesState()
      .then((s) => {
        hydratedRef.current = true;
        rawDispatch({ type: 'HYDRATE', state: s });
      })
      .catch(() => {
        hydratedRef.current = true;
      });
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    void saveMesState(state);
  }, [state]);

  const dispatch = useCallback((a: Action) => rawDispatch(a), []);

  const stageLoads = useMemo(() => {
    return state.stages.map((st) => {
      const plannedHours = Math.round(
        state.orders.reduce((s, o) => s + (o.hoursRemainingByStage[st.id] ?? 0), 0) * 10,
      ) / 10;
      const loadPct = Math.round((plannedHours / Math.max(st.dailyCapacityHours, 1)) * 100);
      return { stageId: st.id, plannedHours, capacityHours: st.dailyCapacityHours, loadPct };
    });
  }, [state.stages, state.orders]);

  const overloadedStagesCount = stageLoads.filter((l) => l.loadPct > 100).length;
  const shortageOrdersCount = state.orders.filter((o) => o.materialStatus === 'SHORTAGE').length;

  const totalOk = state.logs.reduce((s, l) => s + l.qtyOk, 0);
  const totalNg = state.logs.reduce((s, l) => s + l.qtyNg, 0);
  const qualityRate = totalOk + totalNg > 0 ? totalOk / (totalOk + totalNg) : 0.96;
  const balancePenalty = overloadedStagesCount * 4;
  const oeePercent = Math.max(62, Math.min(96, Math.round(qualityRate * 92 - balancePenalty)));

  return (
    <MesContext.Provider
      value={{ state, dispatch, stageLoads, overloadedStagesCount, shortageOrdersCount, oeePercent }}
    >
      {children}
    </MesContext.Provider>
  );
}

export function useProductionStore() {
  const ctx = useContext(MesContext);
  if (!ctx) throw new Error('useProductionStore must be used inside ProductionProvider');
  return ctx;
}
