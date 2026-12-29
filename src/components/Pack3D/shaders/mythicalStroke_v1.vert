// the gem's outline. aAlong is how far along the line a point is and aAcross is which edge of the line it's on

attribute float aAlong;
attribute float aAcross;

varying float vAlong;
varying float vAcross;
varying vec2 vPosition;

void main() {
    vAlong = aAlong;
    vAcross = aAcross;
    vPosition = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
