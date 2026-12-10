const SECRET_PATTERNS = [
  { id: "private-key", pattern: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  { id: "aws-access-key", pattern: /\bAKIA[0-9A-Z]{16}\b/ },
  { id: "generic-secret", pattern: /\b(?:api[_-]?key|secret|token)\b\s*[:=]\s*['"][A-Za-z0-9_\-]{16,}['"]/i },
];

export function findSecrets(text, file) {
  const hits = [];
  for (const rule of SECRET_PATTERNS) {
    if (rule.pattern.test(text)) hits.push({ file, id: rule.id });
  }
  return hits;
}
