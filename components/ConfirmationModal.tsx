import React from 'react';

interface ConfirmationModalProps {
  message: React.ReactNode;
  confirmText?: string;
  onConfirm: () => void;
  cancelText?: string;
  onCancel?: () => void; // Make cancel optional
  position?: 'center' | 'top';
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({ message, confirmText = 'Yes (Enter/A)', onConfirm, cancelText = 'No (Esc/B)', onCancel, position = 'center' }) => {
  const isCenter = position === 'center';

  return (
    <div className={`absolute z-50 ${isCenter ? 'inset-0 bg-black bg-opacity-80 flex items-center justify-center' : 'top-8 left-1/2 -translate-x-1/2 w-full max-w-lg'}`}>
      <div className={`text-center shadow-2xl shadow-cyan-500/20 rounded-lg border-2 border-cyan-500/50 ${isCenter ? 'w-full max-w-sm bg-gray-900 p-8' : 'w-full bg-gray-900/90 backdrop-blur-sm p-6'}`}>
        <div className="text-xl font-bold mb-6 text-white">{message}</div>
        <div className={`flex ${onCancel ? 'justify-around' : 'justify-center'}`}>
          <button
            onClick={onConfirm}
            className="px-8 py-3 bg-green-600 text-white text-lg font-bold uppercase rounded-lg hover:bg-green-500 transition-all duration-200"
          >
            {confirmText}
          </button>
          {onCancel && (
            <button
              onClick={onCancel}
              className="px-8 py-3 bg-red-700 text-white text-lg font-bold uppercase rounded-lg hover:bg-red-600 transition-all duration-200"
            >
              {cancelText}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
