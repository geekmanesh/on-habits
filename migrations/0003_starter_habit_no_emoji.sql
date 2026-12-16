-- Default "Brush Teeth" starter habit: drop emoji for everyone (title unchanged).
UPDATE habits
SET emoji = NULL
WHERE archived_at IS NULL
  AND title = 'Brush Teeth'
  AND emoji IS NOT NULL;