-- 유족·당사자의 삭제·비공개 요청을 일반 문의와 구분함
ALTER TYPE "InquiryKind" ADD VALUE IF NOT EXISTS 'REMOVAL';
