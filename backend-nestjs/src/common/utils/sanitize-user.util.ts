export function sanitizeUser(user: any) {
  if (!user) return null;
  const { password, remember_token, ...safeUser } = user;
  return safeUser;
}
