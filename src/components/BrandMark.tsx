import React from 'react';
export default function BrandMark({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 56 56" fill="none" className={className}>
      <circle cx="32" cy="16" r="9" fill="#B86432" />
      <path d="M2 38 17 21 31 38Z" fill="#789A8C" />
      <path d="M19 38 32 12 54 38Z" fill="#456C61" />
      <path d="M32 12 25 25 35 22Z" fill="#F4E7B8" />
      <path d="m6 45 11 1 11-1 11 1 11-1" stroke="#C9962E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}
