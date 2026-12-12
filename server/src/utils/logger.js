export function logEvent(record) {
  const entry = {
    timestamp: new Date().toISOString(),
    level: 'info',
    ...record
  };
  console.log(JSON.stringify(entry));
}
