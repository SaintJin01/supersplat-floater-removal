import { Container, NumericInput } from '@playcanvas/pcui';

import { Events } from '../events';

class FloaterSelection {
    activate: () => void;
    deactivate: () => void;

    constructor(events: Events, parent: HTMLElement, mask: { canvas: HTMLCanvasElement, context: CanvasRenderingContext2D }, canvasContainer: Container) {

        let threshold        = 0.2;
        let searchRadiusFrac = 0.01;
        let maxOpacity       = 0.5;

        const selectToolbar = new Container({
            class: 'select-toolbar',
            hidden: true
        });

        selectToolbar.dom.addEventListener('pointerdown', (e) => {
            e.stopPropagation();
        });

        const thresholdInput = new NumericInput({
            value: threshold,
            placeholder: 'Threshold',
            precision: 3,
            min: 0.001,
            max: 0.999,
            width: 120
        });

        const radiusInput = new NumericInput({
            value: searchRadiusFrac,
            placeholder: 'Range',
            precision: 3,
            min: 0.001,
            max: 0.5,
            width: 120
        });

        const maxOpacityInput = new NumericInput({
            value: maxOpacity,
            placeholder: 'Max Opacity',
            precision: 3,
            min: 0.001,
            max: 0.999,
            width: 120
        });

        selectToolbar.append(thresholdInput);
        selectToolbar.append(radiusInput);
        selectToolbar.append(maxOpacityInput);
        canvasContainer.append(selectToolbar);

        // ── Progress bar UI ───────────────────────────────────────────────────
        const loadingEl = document.createElement('div');
        Object.assign(loadingEl.style, {
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            display: 'none',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '6px',
            pointerEvents: 'none',
            zIndex: '9999'
        });

        const track = document.createElement('div');
        Object.assign(track.style, {
            width: '200px',
            height: '4px',
            background: 'rgba(255,255,255,0.15)',
            borderRadius: '2px',
            overflow: 'hidden'
        });

        const fill = document.createElement('div');
        Object.assign(fill.style, {
            width: '0%',
            height: '100%',
            background: '#fff',
            borderRadius: '2px',
            transition: 'width 0.1s linear'
        });

        const progressLabel = document.createElement('div');
        Object.assign(progressLabel.style, {
            color: 'rgba(255,255,255,0.7)',
            fontSize: '11px',
            fontFamily: 'monospace'
        });
        progressLabel.textContent = '0%';

        track.appendChild(fill);
        loadingEl.appendChild(track);
        loadingEl.appendChild(progressLabel);
        canvasContainer.dom.appendChild(loadingEl);

        const showLoading = () => { loadingEl.style.display = 'flex'; };
        const hideLoading = () => { loadingEl.style.display = 'none'; };
        const setProgress = (v: number) => {
            const pct = Math.round(v * 100);
            fill.style.width = `${pct}%`;
            progressLabel.textContent = `${pct}%`;
        };

        events.on('select.floaterFill.progress', (v: number) => {
            setProgress(v);
        });

        const afterPaint = () => new Promise<void>(resolve =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
        );

        thresholdInput.on('change', () => { threshold = thresholdInput.value; });
        radiusInput.on('change', () => { searchRadiusFrac = radiusInput.value; });
        maxOpacityInput.on('change', () => { maxOpacity = maxOpacityInput.value; });

        const isPrimary = (e: PointerEvent) => {
            return e.pointerType === 'mouse' ? e.button === 0 : e.isPrimary;
        };

        let clicked = false;

        const pointerdown = (e: PointerEvent) => {
            if (!clicked && isPrimary(e)) {
                clicked = true;
            }
        };

        const pointermove = () => {
            clicked = false;
        };

        const pointerup = async (e: PointerEvent) => {
            if (clicked && isPrimary(e)) {
                clicked = false;

                const width = canvasContainer.dom.clientWidth || 1;
                const height = canvasContainer.dom.clientHeight || 1;
                const point = {
                    x: Math.max(0, Math.min(1, e.offsetX / width)),
                    y: Math.max(0, Math.min(1, e.offsetY / height))
                };

                const op = e.shiftKey ? 'add' : (e.ctrlKey ? 'remove' : 'set');
                setProgress(0);
                showLoading();
                await afterPaint();
                try {
                    await events.invoke('select.floaterFill', op, point, threshold, searchRadiusFrac, maxOpacity);
                } finally {
                    hideLoading();
                }
            }
        };

        this.activate = () => {
            parent.style.display = 'block';
            selectToolbar.hidden = false;
            canvasContainer.dom.addEventListener('pointerdown', pointerdown);
            canvasContainer.dom.addEventListener('pointermove', pointermove);
            canvasContainer.dom.addEventListener('pointerup', pointerup, true);
        };

        this.deactivate = () => {
            parent.style.display = 'none';
            selectToolbar.hidden = true;
            hideLoading();
            canvasContainer.dom.removeEventListener('pointerdown', pointerdown);
            canvasContainer.dom.removeEventListener('pointermove', pointermove);
            canvasContainer.dom.removeEventListener('pointerup', pointerup);
        };
    }
}

export { FloaterSelection };
