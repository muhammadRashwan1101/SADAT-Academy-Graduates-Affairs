import { AuthUser } from '../context/AuthContext';

export const CAREER_PORTAL_BASE_URL =
  import.meta.env.VITE_CAREER_PORTAL_URL?.trim() || 'http://localhost:5174';

/**
 * Builds the standalone Career Intelligent Portal URL with the authenticated
 * student's account and academic profile info attached for OAuth / SSO handoff.
 */
export function buildCareerPortalUrl(
  user: AuthUser | null,
  profile: Record<string, any> | null,
  token: string | null
): string {
  const targetUrl = new URL('/api/v1/auth/oauth/callback', CAREER_PORTAL_BASE_URL);
  const params = targetUrl.searchParams;

  params.set('source', 'sadat_graduates_affairs');
  params.set('oauth_intent', 'sso_handoff');

  if (user) {
    params.set('user_id', user.id);
    params.set('email', user.email);
    params.set('name', user.name);
    params.set('role', user.role);
    if (user.accountStatus) {
      params.set('account_status', user.accountStatus);
    }
  }

  if (profile) {
    const personal = profile.personalInformation || {};
    const academic = profile.academicInformation || {};

    const profileFields: Record<string, unknown> = {
      student_id: profile.studentId,
      national_id: profile.nationalId || personal.nationalId,
      name_ar: personal.fullNameAr || profile.nameAr,
      name_en: personal.fullNameEn || profile.nameEn,
      faculty: academic.faculty || profile.faculty,
      department: academic.department || profile.department,
      graduation_year: academic.graduationYear ?? profile.graduationYear,
      gpa: academic.cumulativeGpa ?? profile.gpa,
      grade: academic.gradeEquivalent || profile.grade,
      phone: personal.phone || profile.phone,
    };

    for (const [key, value] of Object.entries(profileFields)) {
      if (value !== undefined && value !== null && value !== '') {
        params.set(key, String(value));
      }
    }
  }

  if (token) {
    params.set('token', token);
  }

  return targetUrl.toString();
}

export function navigateToCareerPortal(
  user: AuthUser | null,
  profile: Record<string, any> | null,
  token: string | null
): void {
  const url = buildCareerPortalUrl(user, profile, token);
  window.location.assign(url);
}
