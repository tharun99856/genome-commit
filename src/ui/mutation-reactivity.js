/**
 * ═══════════════════════════════════════════════════════════════
 * MUTATION-REACTIVE UI CONTROLLER
 * Updates CSS variables based on slider values for infection scaling
 * ═══════════════════════════════════════════════════════════════
 */

(function initMutationReactivity() {
  // Wait for DOM to be ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', attachListeners);
  } else {
    attachListeners();
  }

  function attachListeners() {
    // Find slider elements by their classes (as they appear in NoiseControls component)
    const substitutionSlider = document.querySelector('.substitution-slider');
    const dropoutSlider = document.querySelector('.dropout-slider');
    const readsSlider = document.querySelector('.reads-slider');

    // Update CSS variables whenever sliders change
    if (substitutionSlider) {
      substitutionSlider.addEventListener('input', (e) => {
        // Normalize to 0-1 range (slider goes 0-0.10)
        const normalized = parseFloat(e.target.value) / 0.10;
        document.documentElement.style.setProperty('--mutation', normalized.toFixed(3));
      });
    }

    if (dropoutSlider) {
      dropoutSlider.addEventListener('input', (e) => {
        // Normalize to 0-1 range (slider goes 0-0.10)
        const normalized = parseFloat(e.target.value) / 0.10;
        document.documentElement.style.setProperty('--dropout', normalized.toFixed(3));
      });
    }

    if (readsSlider) {
      readsSlider.addEventListener('input', (e) => {
        // Normalize to 0-1 range (slider goes 1-20, invert so more reads = less corruption visual)
        const normalized = 1 - ((parseFloat(e.target.value) - 1) / 19);
        document.documentElement.style.setProperty('--coverage', normalized.toFixed(3));
      });
    }

    // Set initial values on page load
    if (substitutionSlider) {
      const normalized = parseFloat(substitutionSlider.value) / 0.10;
      document.documentElement.style.setProperty('--mutation', normalized.toFixed(3));
    }

    if (dropoutSlider) {
      const normalized = parseFloat(dropoutSlider.value) / 0.10;
      document.documentElement.style.setProperty('--dropout', normalized.toFixed(3));
    }

    if (readsSlider) {
      const normalized = 1 - ((parseFloat(readsSlider.value) - 1) / 19);
      document.documentElement.style.setProperty('--coverage', normalized.toFixed(3));
    }
  }
})();
