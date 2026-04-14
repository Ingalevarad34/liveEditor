export default function NeonButton({ children, className = "", ...props }) {
  return (
    <button className={`neon-button ${className}`.trim()} {...props}>
      {children}
    </button>
  );
}
