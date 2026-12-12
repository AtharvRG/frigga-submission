import { AppError } from './AppError.js';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

function parsePositiveInteger(value, name, fallback) {
  if (value === undefined) return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new AppError(`${name} must be a positive integer`, 400);
  }
  return parsed;
}

export function parsePagination(query) {
  const page = parsePositiveInteger(query.page, 'page', 1);
  const requestedLimit = parsePositiveInteger(query.limit, 'limit', DEFAULT_LIMIT);
  const limit = Math.min(requestedLimit, MAX_LIMIT);
  return { page, limit, skip: (page - 1) * limit };
}

export function paginationMetadata(page, limit, total) {
  return { page, limit, total, totalPages: Math.ceil(total / limit) };
}
