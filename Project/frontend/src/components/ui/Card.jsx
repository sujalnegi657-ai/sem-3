export default function Card({ children, className = '', hover = false, ...props }) {
  return (
    <div
      className={`${hover ? 'kp-card-hover' : 'kp-card'} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
