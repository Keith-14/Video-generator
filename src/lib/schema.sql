CREATE TABLE IF NOT EXISTS videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "originalPrompt" TEXT NOT NULL,
  "enhancedPrompt" TEXT,
  "s3Url" TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  "createdAt" TIMESTAMPTZ DEFAULT now()
);
