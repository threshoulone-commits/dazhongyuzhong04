import React, { useState } from 'react';
import { TideScene } from './components/TideScene';
import { Controls } from './components/Controls';
import { INITIAL_STATE, SimulationState } from './types';

function App() {
  const [simState, setSimState] = useState<SimulationState>(INITIAL_STATE);

  const handleStateChange = (newState: Partial<SimulationState>) => {
    setSimState((prev) => ({ ...prev, ...newState }));
  };

  return (
    <div className="relative w-full h-full bg-black">
      {/* 3D Scene Container */}
      <div className="absolute inset-0 z-0">
        <TideScene state={simState} />
      </div>

      {/* UI Overlay */}
      <Controls state={simState} onChange={handleStateChange} />
    </div>
  );
}

export default App;