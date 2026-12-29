// Zero-rerender mutable touch steering state read directly by UfoRover's useFrame loop.
export const touchInput = {
  forward: 0,
  right: 0,
  boost: false,
};

// Zero-rerender shared rover motion state read by CameraRig (boost FOV) & thruster trail.
export const roverRuntime = {
  speedRatio: 0,
  boosting: false,
  heading: 0.35,
};
