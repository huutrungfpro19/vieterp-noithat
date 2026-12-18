import { NextRequest, NextResponse } from 'next/server';
import { isSupabaseEnabled, sbFetch } from '@/lib/supabase';

interface PublicCandidateRow {
  cand_code?: string;
  full_name?: string;
  phone?: string;
  email?: string;
  birth_year?: number;
  address?: string;
  position_title?: string;
  exp_years?: number;
  expected_salary?: number;
  notes?: string;
  face_photo?: string | null;
  profile_updated_at?: string | null;
}

const PUBLIC_SELECT =
  'cand_code,full_name,phone,email,birth_year,address,position_title,exp_years,expected_salary,notes,face_photo,profile_updated_at';

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token')?.trim() || '';
  if (!token) {
    return NextResponse.json(
      { error: 'Thiếu mã xác thực (token) cập nhật hồ sơ.' },
      { status: 400 },
    );
  }

  if (!isSupabaseEnabled()) {
    return NextResponse.json(
      { error: 'Hệ thống chưa bật kết nối cơ sở dữ liệu.' },
      { status: 503 },
    );
  }

  try {
    const res = await sbFetch<PublicCandidateRow[]>(
      `rec_candidates?select=${PUBLIC_SELECT}&update_token=eq.${encodeURIComponent(token)}&limit=1`,
    );
    const row = res.data?.[0];
    if (!row) {
      return NextResponse.json(
        { error: 'Đường dẫn cập nhật không hợp lệ hoặc ứng viên không tồn tại.' },
        { status: 404 },
      );
    }

    // Strict data isolation: only return public self-editable candidate fields
    return NextResponse.json({
      candidate: {
        candCode: String(row.cand_code || ''),
        fullName: String(row.full_name || ''),
        phone: String(row.phone || ''),
        email: String(row.email || ''),
        birthYear: Number(row.birth_year ?? 1996),
        address: String(row.address || ''),
        position: String(row.position_title || ''),
        expYears: Number(row.exp_years ?? 0),
        expectedSalary: Number(row.expected_salary ?? 0),
        notes: String(row.notes || ''),
        facePhoto: row.face_photo ? String(row.face_photo) : null,
        profileUpdatedAt: row.profile_updated_at ? String(row.profile_updated_at) : null,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Lỗi tải hồ sơ ứng viên.' },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  if (!isSupabaseEnabled()) {
    return NextResponse.json(
      { error: 'Hệ thống chưa bật kết nối cơ sở dữ liệu.' },
      { status: 503 },
    );
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const token = String(body.token || '').trim();
    if (!token) {
      return NextResponse.json(
        { error: 'Thiếu mã xác thực (token) cập nhật hồ sơ.' },
        { status: 400 },
      );
    }

    const fullName = String(body.fullName || '').trim();
    const phone = String(body.phone || '').trim();
    if (!fullName || !phone) {
      return NextResponse.json(
        { error: 'Vui lòng nhập đầy đủ Họ tên và Số điện thoại.' },
        { status: 400 },
      );
    }

    const existing = await sbFetch<Array<{ candidate_id: string }>>(
      `rec_candidates?select=candidate_id&update_token=eq.${encodeURIComponent(token)}&limit=1`,
    );
    if (!existing.data?.[0]) {
      return NextResponse.json(
        { error: 'Đường dẫn cập nhật không hợp lệ hoặc đã hết hạn.' },
        { status: 404 },
      );
    }

    const profileUpdatedAt = new Date().toISOString();
    const patch: Record<string, unknown> = {
      full_name: fullName,
      phone,
      email: String(body.email || '').trim(),
      birth_year: Number(body.birthYear ?? 1996),
      address: String(body.address || '').trim(),
      exp_years: Number(body.expYears ?? 0),
      expected_salary: Number(body.expectedSalary ?? 0),
      notes: String(body.notes || '').trim(),
      profile_updated_at: profileUpdatedAt,
    };
    if (body.facePhoto !== undefined) {
      patch.face_photo = body.facePhoto ? String(body.facePhoto) : null;
    }

    await sbFetch(`rec_candidates?update_token=eq.${encodeURIComponent(token)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });

    return NextResponse.json({ ok: true, profileUpdatedAt });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Lỗi cập nhật hồ sơ ứng viên.' },
      { status: 500 },
    );
  }
}
