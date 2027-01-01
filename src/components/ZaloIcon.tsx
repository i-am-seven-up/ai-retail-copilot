export interface ZaloIconProps {
  size?: number;
  className?: string;
}

export function ZaloIcon({ size = 18, className }: ZaloIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="24" height="24" rx="6" fill="#0068FF" />
      <path
        d="M6.2 8.2H11.5L6.3 15.1V15.8H11.7V14.3H8.2L13.4 7.4V6.7H6.2V8.2Z"
        fill="white"
      />
      <path
        d="M15.4 10.1C13.9 10.1 12.8 11.2 12.8 12.9C12.8 14.6 13.9 15.8 15.4 15.8C16.2 15.8 16.8 15.5 17.2 15V15.7H18.6V10.2H17.2V10.9C16.8 10.4 16.2 10.1 15.4 10.1ZM15.7 14.4C14.8 14.4 14.2 13.8 14.2 12.9C14.2 12 14.8 11.4 15.7 11.4C16.6 11.4 17.2 12 17.2 12.9C17.2 13.8 16.6 14.4 15.7 14.4Z"
        fill="white"
      />
    </svg>
  );
}
