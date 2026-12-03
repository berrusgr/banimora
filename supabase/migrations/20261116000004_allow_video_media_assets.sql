-- ============================================================================
-- Banimora: Video & Animasyon Medya Yükleme Desteği (50 MB + Video MIME Türleri)
-- ============================================================================
-- Mevcut media_assets tablosu ve register_media_asset RPC'si; MP4, WebM, MOV,
-- OGV video dosyaları ile APNG animasyonlarını ve 50 MB boyut sınırını
-- destekleyecek şekilde güncellenir.
-- ============================================================================

ALTER TABLE public.media_assets
  DROP CONSTRAINT IF EXISTS media_assets_mime_type_check;

ALTER TABLE public.media_assets
  ADD CONSTRAINT media_assets_mime_type_check
  CHECK (
    mime_type IN (
      'image/png',
      'image/jpeg',
      'image/webp',
      'image/gif',
      'image/apng',
      'image/svg+xml',
      'video/mp4',
      'video/webm',
      'video/ogg',
      'video/quicktime',
      'audio/mpeg',
      'audio/mp3',
      'audio/wav',
      'audio/wave',
      'audio/x-wav',
      'audio/ogg',
      'audio/webm',
      'audio/mp4',
      'audio/aac'
    )
  );

ALTER TABLE public.media_assets
  DROP CONSTRAINT IF EXISTS media_assets_byte_size_check;

ALTER TABLE public.media_assets
  ADD CONSTRAINT media_assets_byte_size_check
  CHECK (byte_size > 0 AND byte_size <= 52428800);

CREATE OR REPLACE FUNCTION public.register_media_asset(
  p_sha256 text,
  p_mime_type text,
  p_byte_size bigint
)
RETURNS public.media_assets
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid;
  v_sha256 text;
  v_mime text;
  v_object_key text;
  v_result public.media_assets;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED: Oturum açılmadan medya kaydı oluşturulamaz.'
      USING ERRCODE = '42501';
  END IF;

  v_sha256 := lower(btrim(COALESCE(p_sha256, '')));
  IF v_sha256 !~ '^[a-f0-9]{64}$' THEN
    RAISE EXCEPTION 'INVALID_SHA256: Geçerli 64 karakterli SHA-256 özeti zorunludur.'
      USING ERRCODE = '22023';
  END IF;

  v_mime := lower(btrim(split_part(COALESCE(p_mime_type, ''), ';', 1)));
  IF v_mime NOT IN (
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/gif',
    'image/apng',
    'image/svg+xml',
    'video/mp4',
    'video/webm',
    'video/ogg',
    'video/quicktime',
    'audio/mpeg',
    'audio/mp3',
    'audio/wav',
    'audio/wave',
    'audio/x-wav',
    'audio/ogg',
    'audio/webm',
    'audio/mp4',
    'audio/aac'
  ) THEN
    RAISE EXCEPTION 'UNSUPPORTED_MEDIA_TYPE: İzin verilmeyen MIME türü.'
      USING ERRCODE = '22023';
  END IF;

  IF p_byte_size IS NULL OR p_byte_size <= 0 OR p_byte_size > 52428800 THEN
    RAISE EXCEPTION 'INVALID_BYTE_SIZE: Dosya boyutu 1 bayt ile 50 MB arasında olmalıdır.'
      USING ERRCODE = '22023';
  END IF;

  v_object_key := format('users/%s/assets/%s', v_uid::text, v_sha256);

  INSERT INTO public.media_assets (
    owner_id,
    sha256,
    object_key,
    mime_type,
    byte_size,
    orphaned_at
  )
  VALUES (
    v_uid,
    v_sha256,
    v_object_key,
    v_mime,
    p_byte_size,
    NULL
  )
  ON CONFLICT ON CONSTRAINT media_assets_owner_sha256_unique
  DO UPDATE SET
    orphaned_at = NULL
  RETURNING * INTO v_result;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.register_media_asset(text, text, bigint)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_media_asset(text, text, bigint)
  TO authenticated;
