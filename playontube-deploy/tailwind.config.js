/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./public/**/*.{html,js}",
    "./public/index.html",
    "./public/css/**/*.css"
  ],
  safelist: [
    'bg-gray-100', 'min-h-screen', 'bg-gradient-to-r', 'from-blue-600', 'to-purple-600', 'text-white', 'shadow-lg',
    'flex', 'justify-between', 'items-center', 'py-4', 'space-x-3', 'text-2xl', 'font-bold', 'space-x-4',
    'text-sm', 'opacity-90', 'space-x-2', 'text-xs', 'opacity-75', 'bg-white', 'bg-opacity-20', 'hover:bg-opacity-30',
    'px-4', 'rounded-lg', 'transition-all', 'grid', 'grid-cols-1', 'md:grid-cols-2', 'lg:grid-cols-4', 'gap-6', 'mb-8',
    'rounded-xl', 'shadow-md', 'p-6', 'border-l-4', 'border-blue-500', 'text-gray-600', 'text-3xl', 'text-gray-900',
    'bg-blue-100', 'rounded-full', 'text-blue-600', 'text-xl', 'border-green-500', 'text-green-600', 'border-purple-500',
    'text-purple-600', 'border-orange-500', 'text-orange-600', 'lg:grid-cols-2', 'gap-8', 'text-lg', 'font-semibold',
    'mb-4', 'absolute', 'inset-0', 'bg-opacity-75', 'text-center', 'text-gray-500', 'py-4', 'mb-4', 'bg-gray-50',
    'rounded-lg', 'flex-wrap', 'gap-4', 'text-gray-700', 'border', 'border-gray-300', 'rounded-md', 'px-3', 'py-1',
    'bg-blue-600', 'hover:bg-blue-700', 'transition-colors', 'bg-gray-500', 'hover:bg-gray-600', 'h-4', 'bg-gray-200',
    'rounded', 'w-3/4', 'mb-2', 'w-1/2', 'overflow-hidden', 'px-6', 'border-b', 'border-gray-200', 'text-gray-500',
    'uppercase', 'tracking-wider', 'bg-white', 'divide-y', 'divide-gray-200', 'text-center', 'disabled:opacity-50',
    'disabled:cursor-not-allowed', 'w-16', 'px-2', 'fixed', 'bg-black', 'bg-opacity-50', 'z-50', 'hidden', 'rounded-lg',
    'space-x-3', 'text-gray-700', 'hover:bg-gray-100', 'transition-colors', 'cursor-pointer', 'font-medium', 'text-right',
    'flex-col', 'items-end', 'space-y-1', 'max-w-2xl', 'mx-4', 'max-h-[80vh]', 'overflow-y-auto'
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}

