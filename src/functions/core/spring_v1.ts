// for animating a number towards a target
// it's the same maths as svelte's spring

export interface Spring {
    value: number;
    velocity: number;
    target: number;
}

export interface SpringSettings {
    stiffness: number;
    damping: number;
}

const REST_THRESHOLD = 0.0001;

export function createSpring(value = 0): Spring {
    return { value, velocity: 0, target: value };
}

// jumps straight to a value with no motion
export function setSpring(spring: Spring, value: number) {
    spring.value = value;
    spring.velocity = 0;
    spring.target = value;
}

// moves the spring forward, frames is how many 60fps frames have passed. returns false once it has come to rest,
// which lets the caller skip drawing when nothing is moving
export function stepSpring(spring: Spring, settings: SpringSettings, frames: number): boolean {
    if (spring.value === spring.target && spring.velocity === 0) return false;

    spring.velocity += ((spring.target - spring.value) * settings.stiffness - spring.velocity * settings.damping) * frames;
    spring.value += spring.velocity * frames;

    if (Math.abs(spring.target - spring.value) < REST_THRESHOLD && Math.abs(spring.velocity) < REST_THRESHOLD) {
        spring.value = spring.target;
        spring.velocity = 0;

        return false;
    }

    return true;
}
