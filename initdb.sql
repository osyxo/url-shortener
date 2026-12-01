-- Таблиця коротких посилань
CREATE TABLE links (
    code         VARCHAR(32)  PRIMARY KEY,                 -- короткий код (він же унікальний ідентифікатор)
    original_url TEXT         NOT NULL,                    -- оригінальна адреса
    is_custom    BOOLEAN      NOT NULL DEFAULT FALSE,      -- TRUE, якщо код (alias) задав користувач
    clicks       INTEGER      NOT NULL DEFAULT 0,          -- кількість переходів
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),      -- дата створення
    CONSTRAINT links_code_format CHECK (code ~ '^[A-Za-z0-9_-]{3,32}$'),
    CONSTRAINT links_clicks_non_negative CHECK (clicks >= 0),
    CONSTRAINT links_url_length CHECK (char_length(original_url) <= 2048)
);

-- Швидкий пошук уже скороченої адреси (лише серед автоматично згенерованих кодів)
CREATE INDEX links_original_url_auto_idx
    ON links (original_url) WHERE is_custom = FALSE;
