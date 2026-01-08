/**
 * QueueSuggestions Component
 * 
 * Shows simple, calm queue wait time suggestions to attendees.
 * Does NOT show ML/AI terminology or technical details.
 */

import React from 'react';
import { Clock, ArrowRight, CheckCircle2 } from 'lucide-react';
import { QueuePrediction } from '../services/queuePredictionService';
import { formatWaitTime, getAlternativeSuggestion } from '../hooks/usePredictiveQueues';

interface QueueSuggestionsProps {
  queuePredictions: QueuePrediction[];
  className?: string;
}

/**
 * Get friendly queue type name for attendees
 */
function getFriendlyQueueName(queueId: string, type: string): string {
  const typeMap: Record<string, string> = {
    restroom: 'Restroom',
    foodstall: 'Food',
    merchandise: 'Merch',
    entry: 'Entry',
    exit: 'Exit',
    ticketing: 'Tickets',
    security: 'Security'
  };
  
  const typeName = typeMap[type] || 'Queue';
  const letter = queueId.split('-').pop() || '';
  
  return `${typeName} ${letter}`;
}

export function QueueSuggestions({ queuePredictions, className = '' }: QueueSuggestionsProps) {
  // Only show suggestions where there's a meaningful time difference
  const suggestions = queuePredictions
    .filter(q => {
      // Only suggest if queue has alternatives
      if (q.alternativeQueues.length === 0) return false;
      
      // Only suggest if the best alternative saves at least 3 minutes
      const timeSaved = q.predictedWaitTime - q.alternativeQueues[0].predictedWaitTime;
      return timeSaved >= 3;
    })
    .sort((a, b) => {
      // Sort by time savings (descending)
      const savingsA = a.predictedWaitTime - a.alternativeQueues[0].predictedWaitTime;
      const savingsB = b.predictedWaitTime - b.alternativeQueues[0].predictedWaitTime;
      return savingsB - savingsA;
    })
    .slice(0, 3); // Show top 3 suggestions

  if (suggestions.length === 0) {
    return (
      <div className={`bg-white rounded-lg border border-slate-200 p-4 ${className}`}>
        <div className="flex items-center gap-3 text-center">
          <CheckCircle2 className="w-5 h-5 text-emerald-500 mx-auto" />
          <p className="text-sm text-slate-600">All queues looking good!</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-lg border border-slate-200 p-4 ${className}`}>
      <div className="flex items-center gap-2 mb-3">
        <Clock className="w-4 h-4 text-blue-600" />
        <h3 className="text-sm font-semibold text-slate-900">Save Time</h3>
      </div>
      
      <div className="space-y-2">
        {suggestions.map(queue => {
          const currentQueueName = getFriendlyQueueName(queue.queueId, queuePredictions.find(q => q.queueId === queue.queueId)?.queueId.split('-')[0] || 'queue');
          const altQueue = queue.alternativeQueues[0];
          const altQueueName = getFriendlyQueueName(altQueue.queueId, altQueue.queueId.split('-')[0]);
          const timeSaved = Math.round(queue.predictedWaitTime - altQueue.predictedWaitTime);
          
          return (
            <div
              key={queue.queueId}
              className="p-3 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium text-slate-700">
                  {currentQueueName}
                </span>
                <span className="text-xs font-semibold text-red-600">
                  ~{Math.round(queue.predictedWaitTime)} min
                </span>
              </div>
              
              <div className="flex items-center gap-2 text-xs">
                <ArrowRight className="w-3 h-3 text-emerald-600" />
                <span className="text-slate-600">Try</span>
                <span className="font-semibold text-slate-900">{altQueueName}</span>
                <span className="text-slate-600">instead:</span>
                <span className="font-semibold text-emerald-600">
                  ~{Math.round(altQueue.predictedWaitTime)} min
                </span>
              </div>
              
              <div className="mt-1 text-xs text-emerald-700 font-medium">
                Save {timeSaved} minutes
              </div>
            </div>
          );
        })}
      </div>
      
      <p className="text-xs text-slate-500 mt-3 border-t border-slate-200 pt-2">
        Wait times are estimates and may vary
      </p>
    </div>
  );
}

/**
 * Compact inline queue suggestion
 */
export function InlineQueueSuggestion({ queuePredictions }: QueueSuggestionsProps) {
  const bestSuggestion = queuePredictions
    .filter(q => {
      if (q.alternativeQueues.length === 0) return false;
      const timeSaved = q.predictedWaitTime - q.alternativeQueues[0].predictedWaitTime;
      return timeSaved >= 3;
    })
    .sort((a, b) => {
      const savingsA = a.predictedWaitTime - a.alternativeQueues[0].predictedWaitTime;
      const savingsB = b.predictedWaitTime - b.alternativeQueues[0].predictedWaitTime;
      return savingsB - savingsA;
    })[0];

  if (!bestSuggestion) return null;

  const currentQueueName = getFriendlyQueueName(bestSuggestion.queueId, bestSuggestion.queueId.split('-')[0]);
  const altQueue = bestSuggestion.alternativeQueues[0];
  const altQueueName = getFriendlyQueueName(altQueue.queueId, altQueue.queueId.split('-')[0]);
  const timeSaved = Math.round(bestSuggestion.predictedWaitTime - altQueue.predictedWaitTime);

  return (
    <div className="flex items-center gap-2 p-2 bg-blue-50 rounded-lg border border-blue-200">
      <Clock className="w-3 h-3 text-blue-600 flex-shrink-0" />
      <p className="text-xs text-slate-700">
        <span className="font-medium">{currentQueueName}:</span> {Math.round(bestSuggestion.predictedWaitTime)}min
        <ArrowRight className="w-3 h-3 inline mx-1 text-emerald-600" />
        <span className="font-semibold text-emerald-700">{altQueueName}: {Math.round(altQueue.predictedWaitTime)}min</span>
      </p>
    </div>
  );
}
