/**
 * HASTAVAK - Gestures Page
 * ----------------------------------------------------------------------------
 * Manage trained ISL gestures: search, edit (name/description inline), retrain,
 * and delete gestures.
 */

import { useMemo, useState } from 'react';
import { trainingService } from '../services/training';

interface GesturesPageProps {
  onBack?: () => void;
}

export default function GesturesPage({ onBack }: GesturesPageProps) {
  const [gestures, setGestures] = useState(() => trainingService.getGestures());
  const [searchQuery, setSearchQuery] = useState('');
  const [editingGesture, setEditingGesture] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');

  const filteredGestures = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return gestures.filter(
      (gesture) =>
        gesture.name.toLowerCase().includes(query) ||
        (gesture.description ?? '').toLowerCase().includes(query),
    );
  }, [gestures, searchQuery]);

  const refreshGestures = () => {
    setGestures(trainingService.getGestures());
  };

  const cancelEdit = () => {
    setEditingGesture(null);
    setEditName('');
    setEditDescription('');
  };

  const startEdit = (name: string) => {
    const gesture = gestures.find((g) => g.name === name);
    setEditingGesture(name);
    setEditName(name);
    setEditDescription(gesture?.description ?? '');
  };

  const handleSave = (currentName: string) => {
    const newName = editName.trim();
    const newDesc = editDescription.trim();

    if (!newName) {
      window.alert('Gesture name cannot be empty.');
      return;
    }

    const existing = gestures.find((g) => g.name === currentName);
    const oldDesc = existing?.description ?? '';

    if (
      newName.toLowerCase() !== currentName.toLowerCase() &&
      gestures.some(
        (gesture) => gesture.name.toLowerCase() === newName.toLowerCase(),
      )
    ) {
      window.alert('A gesture with this name already exists.');
      return;
    }

    if (newName !== currentName) {
      trainingService.renameGesture(currentName, newName);
    }

    const targetName = newName !== currentName ? newName : currentName;
    if (newDesc !== oldDesc) {
      trainingService.updateGestureDescription(targetName, newDesc);
    }

    refreshGestures();
    setEditingGesture(null);
  };

  const handleDelete = (name: string) => {
    const confirmed = window.confirm(
      `Delete gesture "${name}" and all its samples? This action cannot be undone.`,
    );

    if (!confirmed) return;

    trainingService.deleteGesture(name);
    refreshGestures();

    if (editingGesture === name) {
      cancelEdit();
    }
  };

  const handleRetrain = (name: string) => {
    window.location.href = `/train?name=${encodeURIComponent(name)}`;
  };

  return (
    <div className='flex h-full min-h-0 flex-col gap-4'>
      <div className='flex items-center gap-2'>
        {onBack && (
          <button
            type='button'
            onClick={onBack}
            aria-label='Go back'
            className='rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-white/70 transition hover:bg-white/10'>
            ← Back
          </button>
        )}

        <h2 className='text-sm font-semibold uppercase tracking-wider text-saffron-400 md:text-base'>
          Gestures
        </h2>
      </div>

      <p className='text-[11px] text-white/50 md:text-xs'>
        Manage trained ISL gestures: search, edit inline, retrain,
        or delete.
      </p>

      {/* Search */}
      <div className='glass-panel p-3'>
        <div className='relative w-full'>
          <input
            type='search'
            placeholder='Search by gesture name or description...'
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            aria-label='Search gestures'
            className='w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2 pr-20 text-sm text-white outline-none focus:ring-2 focus:ring-saffron-500'
          />
          <span className='pointer-events-none absolute right-3 top-3 text-[10px] text-white/40'>
            {filteredGestures.length} of {gestures.length}
          </span>
        </div>
      </div>

      {/* Gestures table */}
      <section className='glass-panel min-h-0 flex-1 overflow-auto p-3 md:p-4'>
        <div className='overflow-x-auto'>
          <table className='w-full min-w-[650px] border-collapse text-left'>
            <thead>
              <tr className='border-b border-white/10'>
                <th className='w-1/4 pb-3 pr-3 text-[10px] uppercase tracking-wider text-white/60'>
                  Gesture Name
                </th>
                <th className='w-2/5 pb-3 pr-3 text-[10px] uppercase tracking-wider text-white/60'>
                  Description
                </th>
                <th className='w-20 pb-3 text-center text-[10px] uppercase tracking-wider text-white/60'>
                  Samples
                </th>
                <th className='pb-3 text-right text-[10px] uppercase tracking-wider text-white/60'>
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {filteredGestures.length === 0 ? (
                <tr>
                  <td
                    className='py-8 text-center text-[11px] text-white/50'
                    colSpan={4}>
                    {searchQuery.trim()
                      ? 'No gestures match your search.'
                      : 'No gestures trained yet. Go to Train Gestures to create your first sign.'}
                  </td>
                </tr>
              ) : (
                filteredGestures.map((gesture) => {
                  const isEditing = editingGesture === gesture.name;

                  return (
                    <tr
                      key={gesture.name}
                      className='border-b border-white/5 transition hover:bg-white/5'>
                      <td className='py-3 pr-3 align-top'>
                        {isEditing ? (
                          <input
                            type='text'
                            value={editName}
                            onChange={(event) => setEditName(event.target.value)}
                            onKeyDown={(event) => {
                              if (event.key === 'Enter') {
                                handleSave(gesture.name);
                              } else if (event.key === 'Escape') {
                                cancelEdit();
                              }
                            }}
                            aria-label={`Rename ${gesture.name}`}
                            autoFocus
                            className='w-full rounded border border-white/20 bg-white/10 px-2 py-1 text-sm text-white outline-none focus:ring-1 focus:ring-saffron-500'
                          />
                        ) : (
                          <span
                            onClick={() => startEdit(gesture.name)}
                            className='cursor-pointer font-medium text-saffron-400 hover:underline'
                          >
                            {gesture.name}
                          </span>
                        )}
                      </td>

                      <td className='py-3 pr-3 align-top'>
                        {isEditing ? (
                          <input
                            type='text'
                            value={editDescription}
                            onChange={(event) =>
                              setEditDescription(event.target.value)
                            }
                            onKeyDown={(event) => {
                              if (event.key === 'Enter') {
                                handleSave(gesture.name);
                              } else if (event.key === 'Escape') {
                                cancelEdit();
                              }
                            }}
                            aria-label={`Edit description for ${gesture.name}`}
                            className='w-full rounded border border-white/20 bg-white/10 px-2 py-1 text-sm text-white outline-none focus:ring-1 focus:ring-saffron-500'
                          />
                        ) : (
                          <span
                            onClick={() => startEdit(gesture.name)}
                            className={
                              gesture.description
                                ? 'cursor-pointer text-white/80 hover:underline'
                                : 'cursor-pointer italic text-white/40 hover:underline'
                            }>
                            {gesture.description || 'No description added'}
                          </span>
                        )}
                      </td>

                      <td className='py-3 text-center align-top'>
                        <span className='rounded bg-white/10 px-2 py-1 text-[10px] text-white/70'>
                          {gesture.sampleCount}
                        </span>
                      </td>

                      <td className='py-3 text-right align-top'>
                        <div className='flex flex-wrap justify-end gap-1'>
                          {isEditing ? (
                            <>
                              <button
                                type='button'
                                onClick={() => handleSave(gesture.name)}
                                aria-label='Save changes'
                                className='rounded bg-green-500 px-2 py-1 text-[12px] font-semibold text-white transition hover:bg-green-600'>
                                ✓
                              </button>
                              <button
                                type='button'
                                onClick={cancelEdit}
                                aria-label='Cancel'
                                className='rounded border border-white/10 bg-white/10 px-2 py-1 text-[12px] text-white/60 transition hover:bg-white/20 hover:text-rose-400'>
                                ✗
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type='button'
                                onClick={() => handleRetrain(gesture.name)}
                                className='rounded bg-saffron-500 px-2 py-1 text-[10px] font-semibold text-white transition hover:bg-saffron-400'>
                                Retrain
                              </button>
                              <button
                                type='button'
                                onClick={() => handleDelete(gesture.name)}
                                className='rounded border border-rose-500/30 bg-rose-500/20 px-2 py-1 text-[10px] text-rose-400 transition hover:bg-rose-500/30'>
                                Delete
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
