import React, { useState } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import {
  XMarkIcon,
  TrashIcon,
  ArchiveBoxIcon,
  TagIcon,
  EnvelopeOpenIcon,
  EnvelopeIcon,
  StarIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import { useAppStore } from '../store';

export function BulkActions() {
  const {
    getSelectedEmails,
    toggleBulkActions,
    deselectAll,
    removeEmails,
    updateEmail,
    labels
  } = useAppStore();

  const [isLoading, setIsLoading] = useState(false);
  const [selectedAction, setSelectedAction] = useState<string | null>(null);
  
  const selectedEmails = getSelectedEmails();
  const selectedIds = selectedEmails.map(email => email.id);

  const actions = [
    {
      id: 'mark-read',
      label: 'Mark as Read',
      icon: EnvelopeOpenIcon,
      color: 'text-blue-600 hover:bg-blue-50',
      action: async () => {
        await chrome.runtime.sendMessage({
          action: 'markAsRead',
          messageIds: selectedIds
        });
        selectedEmails.forEach(email => {
          updateEmail(email.id, { isUnread: false });
        });
      }
    },
    {
      id: 'mark-unread',
      label: 'Mark as Unread',
      icon: EnvelopeIcon,
      color: 'text-green-600 hover:bg-green-50',
      action: async () => {
        await chrome.runtime.sendMessage({
          action: 'markAsUnread',
          messageIds: selectedIds
        });
        selectedEmails.forEach(email => {
          updateEmail(email.id, { isUnread: true });
        });
      }
    },
    {
      id: 'add-star',
      label: 'Add Star',
      icon: StarIcon,
      color: 'text-yellow-600 hover:bg-yellow-50',
      action: async () => {
        await chrome.runtime.sendMessage({
          action: 'addLabel',
          messageIds: selectedIds,
          labelId: 'STARRED'
        });
        selectedEmails.forEach(email => {
          updateEmail(email.id, { 
            isImportant: true,
            labels: [...email.labels, 'STARRED']
          });
        });
      }
    },
    {
      id: 'archive',
      label: 'Archive',
      icon: ArchiveBoxIcon,
      color: 'text-indigo-600 hover:bg-indigo-50',
      action: async () => {
        await chrome.runtime.sendMessage({
          action: 'archiveMessages',
          messageIds: selectedIds
        });
        removeEmails(selectedIds);
      }
    },
    {
      id: 'delete',
      label: 'Move to Trash',
      icon: TrashIcon,
      color: 'text-red-600 hover:bg-red-50',
      action: async () => {
        await chrome.runtime.sendMessage({
          action: 'trashMessages',
          messageIds: selectedIds
        });
        removeEmails(selectedIds);
      },
      requireConfirm: true
    }
  ];

  const handleAction = async (action: typeof actions[0]) => {
    if (action.requireConfirm && selectedAction !== action.id) {
      setSelectedAction(action.id);
      return;
    }

    setIsLoading(true);
    try {
      await action.action();
      toast.success(`${action.label} completed for ${selectedIds.length} emails`);
      deselectAll();
      toggleBulkActions();
    } catch (error) {
      console.error(`Failed to ${action.label}:`, error);
      toast.error(`Failed to ${action.label.toLowerCase()}`);
    } finally {
      setIsLoading(false);
      setSelectedAction(null);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 bg-black bg-opacity-50 flex items-end justify-center z-50"
      onClick={toggleBulkActions}
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: "spring", damping: 25, stiffness: 500 }}
        className="bg-white rounded-t-2xl w-full max-w-md p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">
            Bulk Actions
          </h3>
          <button
            onClick={toggleBulkActions}
            className="p-2 hover:bg-gray-100 rounded-lg"
          >
            <XMarkIcon className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Selected Count */}
        <div className="bg-blue-50 rounded-lg p-3 mb-4">
          <p className="text-sm text-blue-800">
            <strong>{selectedIds.length}</strong> emails selected
          </p>
        </div>

        {/* Actions Grid */}
        <div className="space-y-2">
          {actions.map((action) => {
            const isConfirming = selectedAction === action.id;
            
            return (
              <motion.button
                key={action.id}
                onClick={() => handleAction(action)}
                disabled={isLoading}
                className={clsx(
                  'w-full flex items-center space-x-3 p-3 rounded-lg transition-colors disabled:opacity-50',
                  isConfirming
                    ? 'bg-red-50 border-2 border-red-200'
                    : action.color,
                  'hover:shadow-sm'
                )}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                {isConfirming ? (
                  <ExclamationTriangleIcon className="w-5 h-5 text-red-600" />
                ) : (
                  <action.icon className="w-5 h-5" />
                )}
                
                <span className={clsx(
                  'font-medium',
                  isConfirming ? 'text-red-900' : ''
                )}>
                  {isConfirming ? `Confirm ${action.label}?` : action.label}
                </span>
                
                {isLoading && selectedAction === action.id && (
                  <motion.div
                    className="ml-auto w-4 h-4 border-2 border-current border-t-transparent rounded-full"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  />
                )}
              </motion.button>
            );
          })}
        </div>

        {/* Label Actions */}
        {labels.length > 0 && (
          <>
            <div className="border-t border-gray-200 my-4"></div>
            
            <h4 className="text-sm font-medium text-gray-900 mb-2">
              Apply Label
            </h4>
            
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {labels.slice(0, 5).map((label) => (
                <button
                  key={label.id}
                  onClick={async () => {
                    setIsLoading(true);
                    try {
                      await chrome.runtime.sendMessage({
                        action: 'addLabel',
                        messageIds: selectedIds,
                        labelId: label.id
                      });
                      toast.success(`Label "${label.name}" added to ${selectedIds.length} emails`);
                      deselectAll();
                      toggleBulkActions();
                    } catch (error) {
                      toast.error('Failed to add label');
                    } finally {
                      setIsLoading(false);
                    }
                  }}
                  disabled={isLoading}
                  className="w-full flex items-center space-x-3 p-2 hover:bg-gray-50 rounded-lg transition-colors disabled:opacity-50"
                >
                  <TagIcon className="w-4 h-4 text-gray-500" />
                  <span className="text-sm text-gray-700 truncate">{label.name}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {/* Cancel Confirmation */}
        {selectedAction && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <button
              onClick={() => setSelectedAction(null)}
              className="w-full text-sm text-gray-600 hover:text-gray-800 py-2"
            >
              Cancel
            </button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}