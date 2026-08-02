export default function Button({ children, loading, variant = 'primary', className = '', ...props }) {
  const base = 'px-4 py-2.5 rounded-lg text-sm font-medium transition disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2';
  const variants = {
    primary: 'bg-primary hover:bg-primary-dark text-white',
    secondary: 'bg-[#16161F] hover:border-primary border border-[#2E2E44] text-white',
  };
  return (
    <button {...props} disabled={loading || props.disabled} className={`${base} ${variants[variant]} ${className}`}>
      {loading ? 'Please wait…' : children}
    </button>
  );
}
