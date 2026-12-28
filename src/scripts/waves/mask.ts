// The light is at full strength in the middle of the screen and at half strength at the left and right edges.
export const maskShader = `
float maskAt(float across) {
  return 1.0 - abs(across - 0.5);
}`;
