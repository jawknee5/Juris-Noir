import { MessageSquare, Volume2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NpcProfile } from '../types/legal';
import { audioEngine } from '../utils/audioEngine';

interface DialogueModalProps {
  npc: NpcProfile | null;
  onClose: () => void;
  onCredibilityChange: (delta: number) => void;
  onSpeakerChange?: (speakerName: string | null) => void;
}

export function DialogueModal({
  npc,
  onClose,
  onCredibilityChange,
  onSpeakerChange
}: DialogueModalProps) {
  const [nodeId, setNodeId] = useState<string | null>(null);

  const activeNodeId = npc ? (nodeId && npc.nodes[nodeId] ? nodeId : npc.startNodeId) : null;
  const node = npc && activeNodeId ? npc.nodes[activeNodeId] : null;

  useEffect(() => {
    if (!npc || !node) {
      onSpeakerChange?.(null);
      return;
    }
    onSpeakerChange?.(node.speaker);
    audioEngine.playDialogVoice(node.speaker, node.role, node.text);

    return () => {
      audioEngine.stopDialogVoice();
    };
  }, [npc, node, onSpeakerChange]);

  useEffect(() => {
    if (!npc || !node) return;
    if (!(node.isTerminal || node.choices.length === 0)) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        audioEngine.playUiClick('soft');
        audioEngine.stopDialogVoice();
        onSpeakerChange?.(null);
        setNodeId(null);
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [node, npc, onClose, onSpeakerChange]);

  if (!npc || !node) return null;

  return (
    <div className="fixed inset-x-0 bottom-24 z-30 flex justify-center px-4 pointer-events-none">
      <div className="w-full max-w-2xl bg-[#0e121b]/95 border border-amber-500/35 rounded-xl shadow-2xl p-5 pointer-events-auto">
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <MessageSquare className="w-4 h-4 text-amber-400" aria-hidden="true" />
            <div>
              <h3 className="font-display text-base font-semibold text-white">{node.speaker}</h3>
              <p className="text-xs text-amber-300/90">{node.role}</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => audioEngine.playDialogVoice(node.speaker, node.role, node.text)}
              aria-label="Replay character voice"
              title="Replay voice"
              className="p-1.5 text-slate-400 hover:text-amber-300 rounded hover:bg-slate-800 cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.playUiClick('soft');
                audioEngine.stopDialogVoice();
                onSpeakerChange?.(null);
                setNodeId(null);
                onClose();
              }}
              aria-label="Close dialogue"
              className="p-1.5 text-slate-400 hover:text-white rounded hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-200">{node.text}</p>

        <div className="mt-5 flex flex-col gap-2">
          {node.choices.map((choice, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                audioEngine.playUiClick('confirm');
                if (choice.credibilityDelta) {
                  onCredibilityChange(choice.credibilityDelta);
                }
                setNodeId(choice.nextNodeId);
              }}
              className="text-left px-4 py-2.5 text-xs font-medium text-slate-100 bg-[#171d2b] hover:bg-[#1f273a] border border-slate-700 hover:border-amber-400/60 rounded-md transition-colors cursor-pointer"
            >
              {choice.label}
            </button>
          ))}

          {(node.isTerminal || node.choices.length === 0) && (
            <button
              type="button"
              onClick={() => {
                audioEngine.playUiClick('soft');
                audioEngine.stopDialogVoice();
                onSpeakerChange?.(null);
                setNodeId(null);
                onClose();
              }}
              className="self-end px-4 py-2 text-xs font-semibold text-[#0c0f16] bg-amber-400 hover:bg-amber-300 rounded-md transition-colors cursor-pointer"
            >
              Continue Investigation [Space]
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
