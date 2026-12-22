// Marca que el JavaScript está activo antes de pintar la página.
// El CSS usa la clase "js" para esconder lo que el script después maneja (panel, botón flotante).
document.documentElement.classList.add("js");

if (!location.hash && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    try {
        if (!sessionStorage.getItem("intro-vista")) {
            sessionStorage.setItem("intro-vista", "true");
            const clases = document.documentElement.classList;
            clases.add("intro-activa");

            let inicio;
            let anterior;
            let cuadrosEstables = 0;

            function prepararCuadro(tiempo) {
                if (!clases.contains("intro-activa") || clases.contains("intro-lista")) {
                    return;
                }

                if (document.readyState !== "loading") {
                    inicio ??= tiempo;
                    cuadrosEstables = tiempo - anterior < 25 ? cuadrosEstables + 1 : 0;
                    anterior = tiempo;

                    if (cuadrosEstables === 6 || tiempo - inicio >= 1200) {
                        clases.add("intro-lista");
                        return;
                    }
                }

                requestAnimationFrame(prepararCuadro);
            }

            requestAnimationFrame(prepararCuadro);
        }
    } catch {
        // Sin almacenamiento de sesión, la página abre directamente.
    }
}
