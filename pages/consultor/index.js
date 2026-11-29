import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/router";
import { apiFetch } from "../../utils/api.js";
import { Search, Filter, User } from "lucide-react";
import RutaProtegida from "../../components/RutaProtegida";
import Footer from "../../components/footerlinks";
import TarjetaEmpresa from "../../components/tarjetaEmpresaVisPrev.js";
import styles from "../../styles/IndexConsultor.module.css";

export default function IndexConsultor() {
  const router = useRouter();
  const [empresas, setEmpresas] = useState([]);
  const [catalogoGiros, setCatalogoGiros] = useState([]);
  const [catalogoTamanos, setCatalogoTamanos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  // Estados de búsqueda y filtros
  const [busqueda, setBusqueda] = useState("");
  const [filtroGiro, setFiltroGiro] = useState("TODOS");
  const [filtroTamano, setFiltroTamano] = useState("TODOS");

  /* ── Cargar MiPyMEs aprobadas y catálogos desde la BD ── */
  useEffect(() => {
    async function cargarDatos() {
      try {
        const [datosEmpresas, datosCatalogos] = await Promise.all([
          apiFetch("/api/mipymes"),
          apiFetch("/api/mipymes/catalogos").catch(() => null),
        ]);

        setEmpresas(Array.isArray(datosEmpresas) ? datosEmpresas : []);

        if (datosCatalogos) {
          // Soporta tanto { giros: [...], tamanos: [...] } como los nombres directos de tabla
          const girosBD = datosCatalogos.giros || datosCatalogos.catalogo_giro || [];
          const tamanosBD = datosCatalogos.tamanos || datosCatalogos.catalogo_tamano || [];

          setCatalogoGiros(Array.isArray(girosBD) ? girosBD : []);
          setCatalogoTamanos(Array.isArray(tamanosBD) ? tamanosBD : []);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setCargando(false);
      }
    }

    cargarDatos();
  }, []);

  /* ── Opciones de los selectores (BD con respaldo de las empresas cargadas) ── */
  const opcionesGiro = useMemo(() => {
    if (catalogoGiros.length > 0) {
      return [
        "TODOS",
        ...catalogoGiros
          .map((g) => (typeof g === "string" ? g : g.opcion_giro))
          .filter(Boolean),
      ];
    }

    const setGiros = new Set();
    empresas.forEach((e) => {
      const g = e.existencia_fiscal?.catalogo_giro?.opcion_giro;
      if (g) setGiros.add(g);
    });
    return ["TODOS", ...Array.from(setGiros)];
  }, [catalogoGiros, empresas]);

  const opcionesTamano = useMemo(() => {
    if (catalogoTamanos.length > 0) {
      return [
        "TODOS",
        ...catalogoTamanos
          .map((t) => (typeof t === "string" ? t : t.opcion_tamano_empresa))
          .filter(Boolean),
      ];
    }

    const setTamanos = new Set();
    empresas.forEach((e) => {
      const t = e.catalogo_tamano?.opcion_tamano_empresa;
      if (t) setTamanos.add(t);
    });
    return ["TODOS", ...Array.from(setTamanos)];
  }, [catalogoTamanos, empresas]);

  /* ── Filtrar empresas en tiempo real ── */
  const empresasFiltradas = useMemo(() => {
    return empresas.filter((emp) => {
      const nombre = (emp.nombre_comercial || "").toLowerCase();
      const rfc = (emp.existencia_fiscal?.rfc || "").toLowerCase();
      const desc = (emp.descripcion || "").toLowerCase();
      const termino = busqueda.toLowerCase().trim();

      const coincideTexto =
        !termino ||
        nombre.includes(termino) ||
        rfc.includes(termino) ||
        desc.includes(termino);

      const giroEmp = emp.existencia_fiscal?.catalogo_giro?.opcion_giro || "";
      const coincideGiro = filtroGiro === "TODOS" || giroEmp === filtroGiro;

      const tamanoEmp = emp.catalogo_tamano?.opcion_tamano_empresa || "";
      const coincideTamano =
        filtroTamano === "TODOS" || tamanoEmp === filtroTamano;

      return coincideTexto && coincideGiro && coincideTamano;
    });
  }, [empresas, busqueda, filtroGiro, filtroTamano]);

  return (
    <RutaProtegida rolPermitido="consultor">
      <div className={styles.pageWrapper}>
        {/* ════════ BARRA DE NAVEGACIÓN ════════ */}
        <header className={styles.header}>
          <div className={styles.headerInner}>
            <div className={styles.brandTitleGroup}>
              <span className={styles.roleLabel}>PORTAL CONSULTOR</span>
              <h2 className={styles.panelTitle}>Explorador de empresas</h2>
            </div>

            <div className={styles.navSearchFilters}>
              <div className={styles.navSearchBox}>
                <Search size={15} className={styles.navSearchIcon} />
                <input
                  type="text"
                  placeholder="Busca la empresa que te interese..."
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  className={styles.navSearchInput}
                />
              </div>

              <div className={styles.navSelectWrapper}>
                <Filter size={13} className={styles.navSelectIcon} />
                <select
                  value={filtroGiro}
                  onChange={(e) => setFiltroGiro(e.target.value)}
                  className={styles.navSelect}
                >
                  {opcionesGiro.map((g) => (
                    <option key={g} value={g}>
                      {g === "TODOS" ? "Todos los giros" : g}
                    </option>
                  ))}
                </select>
              </div>

              <select
                value={filtroTamano}
                onChange={(e) => setFiltroTamano(e.target.value)}
                className={styles.navSelect}
              >
                {opcionesTamano.map((t) => (
                  <option key={t} value={t}>
                    {t === "TODOS" ? "Todos los tamaños" : t}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.navRightActions}>
              <button
                className={styles.btnProfileIcon}
                onClick={() => router.push("/consultor/cuenta")}
                title="Perfil"
                aria-label="Perfil"
              >
                <User size={17} />
              </button>
            </div>
          </div>
        </header>

        {/* ════════ MAIN ════════ */}
        <main className={styles.main}>
          <div className={styles.container}>
            <div className={styles.pageHeader}>
              <div>
                <h1 className={styles.titulo}>Directorio de MiPyMEs</h1>
                <p className={styles.subtituloTexto}>
                  Consulta el perfil fiscal y operativo verificado antes de
                  postularte o emitir un reporte.
                </p>
              </div>

              {!cargando && !error && (
                <span className={styles.resultCount}>
                  Mostrando <strong>{empresasFiltradas.length}</strong> de{" "}
                  {empresas.length} empresas
                </span>
              )}
            </div>

            {cargando && (
              <p className={styles.mensajeEstado}>
                Cargando directorio de empresas...
              </p>
            )}
            {error && <p className={styles.mensajeError}>⚠ {error}</p>}
            {!cargando && !error && empresasFiltradas.length === 0 && (
              <p className={styles.mensajeEstado}>
                No se encontraron empresas con esos filtros.
              </p>
            )}

            {/* ── GRID DE TARJETAS DE MIPYMES ── */}
            <div className={styles.cardsGrid}>
              {empresasFiltradas.map((emp) => (
                <TarjetaEmpresa
                  key={emp.id_mipyme}
                  empresa={emp}
                  onClick={() => router.push(`/mipyme/${emp.id_mipyme}`)}
                />
              ))}
            </div>
          </div>
        </main>
        <Footer />
      </div>
    </RutaProtegida>
  );
}
