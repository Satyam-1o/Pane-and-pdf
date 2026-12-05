import { ShieldCheck } from 'lucide-react';
import { PRIVACY_STATEMENT } from '../config/app';

export interface PrivacyNoticeProps {
  className?: string;
}

export default function PrivacyNotice({ className = '' }: PrivacyNoticeProps) {
  return (
    <p className={`flex items-start gap-2 text-xs leading-relaxed ${className}`}>
      <ShieldCheck size={14} className="mt-0.5 shrink-0 text-brand" />
      {PRIVACY_STATEMENT}
    </p>
  );
}
