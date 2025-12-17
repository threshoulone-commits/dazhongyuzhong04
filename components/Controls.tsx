import React from 'react';
import { SimulationState } from '../types';
import { Settings2, Play, Pause, Info } from 'lucide-react';

interface ControlsProps {
  state: SimulationState;
  onChange: (newState: Partial<SimulationState>) => void;
}

export const Controls: React.FC<ControlsProps> = ({ state, onChange }) => {
  return (
    <div className="absolute top-4 left-4 z-10 w-80 bg-slate-900/90 backdrop-blur-md border border-slate-700 rounded-xl p-5 text-slate-100 shadow-2xl">
      <div className="flex items-center justify-between mb-4 border-b border-slate-700 pb-3">
        <h1 className="text-lg font-bold flex items-center gap-2">
          <Settings2 className="w-5 h-5 text-blue-400" />
          Tidal Controls
        </h1>
        <button
          onClick={() => onChange({ paused: !state.paused })}
          className="p-2 hover:bg-slate-700 rounded-full transition-colors"
          title={state.paused ? "Resume" : "Pause"}
        >
          {state.paused ? <Play className="w-4 h-4 text-green-400" /> : <Pause className="w-4 h-4 text-yellow-400" />}
        </button>
      </div>

      <div className="space-y-6">
        {/* Speed Control */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm font-medium">
            <span className="text-slate-400">Orbit Speed</span>
            <span className="text-blue-300">{state.speed.toFixed(1)}x</span>
          </div>
          <input
            type="range"
            min="0"
            max="5"
            step="0.1"
            value={state.speed}
            onChange={(e) => onChange({ speed: parseFloat(e.target.value) })}
            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500 hover:accent-blue-400 transition-all"
          />
        </div>

        {/* Distance Control */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm font-medium">
            <span className="text-slate-400">Moon Distance</span>
            <span className="text-blue-300">{state.distance.toFixed(1)} units</span>
          </div>
          <input
            type="range"
            min="2.5"
            max="8"
            step="0.1"
            value={state.distance}
            onChange={(e) => onChange({ distance: parseFloat(e.target.value) })}
            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500 hover:accent-blue-400 transition-all"
          />
        </div>

        {/* Intensity Control */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm font-medium">
            <span className="text-slate-400">Tide Force</span>
            <span className="text-blue-300">{(state.tideIntensity * 100).toFixed(0)}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="2.0"
            step="0.1"
            value={state.tideIntensity}
            onChange={(e) => onChange({ tideIntensity: parseFloat(e.target.value) })}
            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-500 hover:accent-purple-400 transition-all"
          />
        </div>

        {/* Toggles */}
        <div className="pt-2 border-t border-slate-700">
          <label className="flex items-center justify-between cursor-pointer group">
            <span className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors">Show Tidal Bulge</span>
            <div className="relative inline-block w-11 h-6 transition duration-200 ease-in-out select-none">
              <input
                type="checkbox"
                checked={state.showTides}
                onChange={(e) => onChange({ showTides: e.target.checked })}
                className="absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer peer checked:right-0 right-5 checked:border-green-400 border-slate-500"
              />
              <label className="block overflow-hidden h-6 rounded-full bg-slate-700 cursor-pointer peer-checked:bg-green-400/20"></label>
            </div>
          </label>
        </div>
      </div>
      
      <div className="mt-6 p-3 bg-blue-900/20 border border-blue-800 rounded text-xs text-blue-200 flex gap-2">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <p>
          This is a visual demo. The red zones indicate high tide (bulging towards and away from the moon), while blue zones indicate low tide.
        </p>
      </div>
    </div>
  );
};