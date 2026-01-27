import { useLocation } from 'wouter';

export function useApiError() {
  const [, navigate] = useLocation();

  const showToast = (message: string) => {
    const toast = document.createElement('div');
    toast.className = 'fixed top-4 right-4 bg-white border border-gray-200 rounded-lg shadow-xl p-4 z-50 max-w-sm animate-[fade-in_0.2s_ease-out]';
    toast.innerHTML = `
      <div class="text-sm font-semibold text-gray-900 mb-1">Error</div>
      <div class="text-sm text-gray-700">${message}</div>
    `;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
  };

  const handle = async (response: Response) => {
    if (response.ok) return;
    let message = 'Something went wrong';
    try {
      const data = await response.json();
      message = data?.error || message;
    } catch {
      // ignore
    }

    switch (response.status) {
      case 401:
        navigate('/login');
        showToast('Session expired. Please log in again.');
        break;
      case 403:
        showToast('Access denied');
        break;
      case 404:
        showToast('Not found');
        break;
      default:
        showToast(message);
    }
    throw new Error(message);
  };

  return { handle };
}
