export default function FormInput({ label, error, ...props }) {
  return (
    <div className="mb-4">
      {label && <label className="block text-sm text-gray-400 mb-1.5">{label}</label>}
      <input
        {...props}
        className={`w-full bg-[#16161F] border rounded-lg px-3 py-2.5 text-sm text-white outline-none transition
          ${error ? 'border-red-500' : 'border-[#2E2E44] focus:border-primary'}`}
      />
      {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
    </div>
  );
}
