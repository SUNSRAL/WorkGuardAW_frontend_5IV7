import { useState } from 'react';
import Link from 'next/link';
import estilo from './tarjetaEmpresaVisPrev.module.css';
import { ShieldCheck, Building2, Users, ArrowUpRight } from 'lucide-react';

export default function TarjetaEmpresa({ empresa, esVistaPrevia = false }) {
    const [errorImagen, setErrorImagen] = useState(false);
    const [errorLogo, setErrorLogo] = useState(false);

    if (!empresa) return null;

    const giro =
        empresa.existencia_fiscal?.catalogo_giro?.opcion_giro || "Giro general";
    const tamano =
        empresa.catalogo_tamano?.opcion_tamano_empresa || "MiPyME";

    const portada = empresa.fotos_mipyme?.[0]?.url_imagen || "";
    const logoEmpresa = empresa.logo_url || "";

    const idEmpresa = empresa.id_mipyme || empresa.id || "";
    const rutaFicha = idEmpresa && !esVistaPrevia ? `/mipyme/${idEmpresa}` : "#";

    const contenidoTarjeta = (
        <article className={estilo.tarjeta}>
            <div className={estilo.contenedorImagen}>
                {portada && !errorImagen ? (
                    <img
                        src={portada}
                        alt={`Fotografía de ${empresa.nombre_comercial}`}
                        className={estilo.imagen}
                        onError={() => setErrorImagen(true)}
                    />
                ) : (
                    <div className={estilo.imagenPredeterminada}>
                        Sin foto de establecimiento
                    </div>
                )}

                {/* Logotipo flotante arriba a la izquierda sobre la imagen */}
                {logoEmpresa && !errorLogo ? (
                    <img
                        src={logoEmpresa}
                        alt="Logo"
                        className={estilo.logoFlotante}
                        onError={() => setErrorLogo(true)}
                    />
                ) : (
                    <div className={estilo.logoFlotanteFallback}>WG</div>
                )}

                <span className={estilo.verifiedBadge}>
                    <ShieldCheck size={12} /> Verificada
                </span>
            </div>

            <div className={estilo.informacion}>
                <span className={estilo.giro}>{giro}</span>

                <h3 className={estilo.nombre}>
                    {empresa.nombre_comercial || "Nombre Comercial"}
                </h3>

                {empresa.descripcion && (
                    <p className={estilo.descripcion}>
                        {empresa.descripcion}
                    </p>
                )}

                <div className={estilo.cardSpecs}>
                    <span className={estilo.specItem}>
                        <Building2 size={12} /> {tamano}
                    </span>
                    <span className={estilo.specDivider}>•</span>
                    <span className={estilo.specItem}>
                        <Users size={12} /> {empresa.numero_trabajadores ?? 0} trab.
                    </span>
                </div>

                <div className={estilo.cardFooter}>
                    <span className={estilo.verFichaLink}>
                        Ver ficha completa <ArrowUpRight size={13} />
                    </span>
                </div>
            </div>
        </article>
    );

    if (esVistaPrevia) {
        return <div className={estilo.enlaceTarjeta}>{contenidoTarjeta}</div>;
    }

    return (
        <Link href={rutaFicha} className={estilo.enlaceTarjeta}>
            {contenidoTarjeta}
        </Link>
    );
}
