export interface SimulationState {
  speed: number;
  distance: number;
  tideIntensity: number;
  showTides: boolean;
  paused: boolean;
}

export const INITIAL_STATE: SimulationState = {
  speed: 1,
  distance: 4,
  tideIntensity: 0.5,
  showTides: true,
  paused: false,
};