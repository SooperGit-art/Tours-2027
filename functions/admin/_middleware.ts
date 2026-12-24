// Password-protects /admin with HTTP Basic Auth on Cloudflare Pages.
// Set ADMIN_USER and ADMIN_PASS as environment variables on the Pages project.
// If they are not set, the admin area stays locked.
export const onRequest = async (context: any) => {
  const { request, env, next } = context;
  const user = env.ADMIN_USER;
  const pass = env.ADMIN_PASS;

  if (!user || !pass) {
    return new Response('Admin access is not configured yet.', { status: 503 });
  }

  const header = request.headers.get('authorization') ?? '';
  const expected = 'Basic ' + btoa(`${user}:${pass}`);

  if (header !== expected) {
    return new Response('Authentication required.', {
      status: 401,
      headers: { 'WWW-Authenticate': 'Basic realm="2027.tours admin"' },
    });
  }

  return next();
};
