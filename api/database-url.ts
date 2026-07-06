function required(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export function buildDatabaseUrl(useTestDatabase = false) {
  const prefix = useTestDatabase ? 'TEST_DATABASE' : 'DATABASE';
  const rawUrl = required(`${prefix}_URL`).replace(/^jdbc:/, '');
  const username = required(`${prefix}_USERNAME`);
  const password = required(`${prefix}_PASSWORD`);

  const url = new URL(rawUrl);
  url.username = username;
  url.password = password;
  if (!url.searchParams.has('schema')) url.searchParams.set('schema', 'public');
  return url.toString();
}
