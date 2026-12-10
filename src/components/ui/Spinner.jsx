export function Spinner(props) {
  const size = props.size || 20;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className="animate-spin">
      <circle cx="12" cy="12" r="10" stroke="rgba(47,123,255,0.2)" strokeWidth="3" fill="none" />
      <path d="M12 2a10 10 0 0 1 10 10" stroke="#2f7bff" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}
