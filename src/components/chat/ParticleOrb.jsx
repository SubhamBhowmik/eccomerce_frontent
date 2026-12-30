import { useEffect, useRef } from "react";

const COUNT = 900;

// A rotating, rippling sphere of dots. Brighter and denser at the rim.
function ParticleOrb({ size = 110, color = "#023620" }) {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const context = canvas.getContext("2d");
        const ratio = window.devicePixelRatio || 1;
        canvas.width = canvas.height = size * ratio;
        context.scale(ratio, ratio);
        context.fillStyle = color;

        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let frame;

        const draw = (time) => {
            const t = time / 1000;
            const cos = Math.cos(t * 0.9);
            const sin = Math.sin(t * 0.9);
            context.clearRect(0, 0, size, size);

            for (let i = 0; i < COUNT; i++) {
                // Spread the points evenly over a sphere.
                const y = 1 - (2 * (i + 0.5)) / COUNT;
                const ring = Math.sqrt(1 - y * y);
                const angle = i * 2.39996;
                const x = Math.cos(angle) * ring;
                const z = Math.sin(angle) * ring;

                const ripple =
                    1 + 0.08 * Math.sin(5 * x + 3 * t) * Math.sin(4 * y + 2 * t) * Math.cos(5 * z);
                const rx = (x * cos - z * sin) * ripple;
                const rz = x * sin + z * cos;
                const radius = size * 0.43;

                context.globalAlpha = 0.5 + 0.5 * Math.pow(1 - Math.abs(rz), 2);
                context.fillRect(size / 2 + rx * radius, size / 2 + y * ripple * radius, 1.7, 1.7);
            }

            if (!still) frame = requestAnimationFrame(draw);
        };

        frame = requestAnimationFrame(draw);
        return () => cancelAnimationFrame(frame);
    }, [size, color]);

    return <canvas ref={canvasRef} style={{ width: size, height: size, flexShrink: 0 }} aria-hidden="true" />;
}

export default ParticleOrb;