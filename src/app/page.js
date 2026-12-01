// src/app/page.js
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { doc, getDoc, collection, addDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { motion } from "framer-motion";
import LoginModal from "@/components/modales/LoginModal";
import CookieBanner from "@/components/modales/CookieBanner";

// Componente auxiliar para el efecto de tipeado fluido
function TextoTipeado({ texto, className = "", delay = 0 }) {
  const letras = Array.from(texto);

  const contenedorAnimacion = {
    hidden: { opacity: 0 },
    visible: (i = 1) => ({
      opacity: 1,
      transition: { staggerChildren: 0.02, delayChildren: delay * i },
    }),
  };

  const letraAnimacion = {
    visible: {
      opacity: 1,
      x: 0,
      y: 0,
      transition: {
        type: "spring",
        damping: 12,
        stiffness: 100,
      },
    },
    hidden: {
      opacity: 0,
      x: -3,
      y: 6,
    },
  };

  return (
    <motion.span
      className={`inline-block ${className}`}
      variants={contenedorAnimacion}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-30px" }}
    >
      {letras.map((letra, index) => (
        <motion.span key={index} variants={letraAnimacion}>
          {letra === " " ? "\u00A0" : letra}
        </motion.span>
      ))}
    </motion.span>
  );
}

export default function HomePage() {
  const [historiaContenido, setHistoriaContenido] = useState("");
  const [radioEnVivo, setRadioEnVivo] = useState(false);
  const [urlStreamRadio, setUrlStreamRadio] = useState("");
  const [isLoginOpen, setIsLoginOpen] = useState(false);

  const router = useRouter();

  useEffect(() => {
    const consultarHistoria = async () => {
      try {
        const snap = await getDoc(doc(db, "configuracion", "historia"));
        if (snap.exists()) {
          setHistoriaContenido(snap.data().contenido || "");
        }
      } catch (e) {
        console.error("Error al consultar la historia:", e);
      }
    };
    consultarHistoria();
  }, []);

  useEffect(() => {
    const consultarEstadoRadio = async () => {
      try {
        const configRef = doc(db, "configuracion", "radio");
        const snap = await getDoc(configRef);
        if (snap.exists()) {
          const data = snap.data();
          setRadioEnVivo(data.enVivo || false);
          setUrlStreamRadio(data.urlStream || "");
        }
      } catch (e) {
        console.error("Error al consultar estado de la radio:", e);
      }
    };
    consultarEstadoRadio();
  }, []);

  return (
    <div data-theme="light" className="min-h-screen flex flex-col justify-between bg-slate-50 text-slate-800 font-sans">
      
      {/* Navbar Superior Institucional */}
      <header className="navbar bg-white border-b border-slate-200 px-4 lg:px-12 sticky top-0 z-40 shadow-xs">
        <div className="navbar-start">
          <div className="dropdown">
            <div tabIndex={0} role="button" className="btn btn-ghost lg:hidden text-slate-800">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h8m-8 6h16" />
              </svg>
            </div>
            <ul tabIndex={0} className="menu menu-sm dropdown-content mt-3 z-[1] p-2 shadow-lg bg-white border border-slate-100 rounded-box w-52 font-semibold text-slate-700">
              <li><a href="#">Inicio</a></li>
              <li><a>Tutorial</a></li>
              <li>
                <button 
                  onClick={() => document.getElementById('historia_modal')?.showModal()}
                  className="hover:text-blue-900 hover:bg-blue-50 rounded-lg text-left w-full cursor-pointer py-2 px-3"
                >
                  Reseña Histórica
                </button>
              </li>
              <li><a href="#contacto">Contacto</a></li>
              <li>
                <button 
                  onClick={() => document.getElementById('radio_modal')?.showModal()}
                  className="flex items-center gap-2 hover:text-blue-900 hover:bg-blue-50 rounded-lg py-2 px-3 text-left w-full cursor-pointer"
                >
                  <span>Radio Escolar</span>
                  {radioEnVivo && (
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-600"></span>
                    </span>
                  )}
                </button>
              </li>
            </ul>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 relative flex items-center justify-center">
              <Image 
                src="/logo.png" 
                alt="Logo Colegio" 
                fill 
                unoptimized
                className="object-contain" 
              />
            </div>
            <div className="hidden sm:flex flex-col">
              <span className="font-bold text-xs text-blue-900 tracking-wide">COLEGIO PROVINCIAL</span>
              <span className="text-[10px] text-slate-500 font-semibold">Virgilio Carlos Ferreyra • Anillaco</span>
            </div>
          </div>
        </div>

        <div className="navbar-center hidden lg:flex">
          <ul className="menu menu-horizontal px-1 font-semibold text-xs text-slate-600 gap-1">
            <li><a href="#" className="hover:text-blue-900 hover:bg-blue-50 rounded-lg">Inicio</a></li>
            <li><a className="hover:text-blue-900 hover:bg-blue-50 rounded-lg">Tutorial</a></li>
            <li>
              <button 
                onClick={() => document.getElementById('historia_modal')?.showModal()}
                className="hover:text-blue-900 hover:bg-blue-50 rounded-lg text-left w-full cursor-pointer py-2 px-3"
              >
                Reseña Histórica
              </button>
            </li>
            <li><a href="#contacto" className="hover:text-blue-900 hover:bg-blue-50 rounded-lg">Contacto</a></li>
            <li>
              <button 
                onClick={() => document.getElementById('radio_modal')?.showModal()}
                className="flex items-center gap-2 hover:text-blue-900 hover:bg-blue-50 rounded-lg py-2 px-3 text-left w-full cursor-pointer" 
              >
                <span>Radio Escolar</span>
                {radioEnVivo && (
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-600"></span>
                  </span>
                )}
              </button>
            </li>
          </ul>
        </div>

        <div className="navbar-end">
  <button 
    onClick={() => document.getElementById('login_modal').showModal()}
    className="btn bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs uppercase tracking-wider px-6 rounded-full shadow-sm"
  >
    Ingresar
  </button>
</div>
      </header>

      {/* Contenido Principal */}
      <section className="flex-1 flex flex-col items-center justify-center text-center px-4 sm:px-6 pt-24 sm:pt-32 pb-16 bg-gradient-to-b from-white to-slate-100 min-h-[calc(100vh-80px)]">
        <div className="max-w-3xl w-full mx-auto space-y-6 flex flex-col items-center justify-center">
          
          <div className="w-full text-center">
            <h1 className="text-xl sm:text-4xl md:text-5xl font-black text-slate-900 tracking-tight leading-snug px-2">
              <TextoTipeado texto="Portal Escolar de Gestión Educativa" />
            </h1>
          </div>

          <div className="w-full max-w-xl text-center">
            <p className="text-xs sm:text-sm md:text-base text-slate-600 leading-relaxed font-normal px-2">
              <TextoTipeado 
                texto="Sistema integrado para el seguimiento académico en tiempo real." 
                delay={0.8} 
              />
            </p>
          </div>

          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.8, duration: 0.6 }}
            className="pt-2 flex flex-col sm:flex-row justify-center items-center gap-3 w-full px-4"
          >
            <button 
  onClick={() => document.getElementById('login_modal').showModal()}
  className="btn bg-[#23b3e8] hover:bg-[#1da2d3] border-none text-white font-bold text-xs uppercase tracking-wider w-full sm:w-auto px-6 h-11 rounded-full shadow-lg shadow-cyan-500/20"
>
  Iniciar Sesión en el Portal
</button>
            <a 
              href="#destinado" 
              className="btn btn-outline border-slate-300 text-slate-700 hover:bg-slate-100 font-bold text-xs uppercase tracking-wider w-full sm:w-auto px-6 h-11 rounded-full flex items-center justify-center"
            >
              Saber Más
            </a>
          </motion.div>

        </div>
      </section>

      {/* SECCIÓN: ¿A quién está destinado el portal? */}
      <section id="destinado" className="py-20 px-6 bg-slate-900 text-slate-100 border-t border-slate-800">
        <div className="max-w-6xl mx-auto space-y-12">
          
          <div className="text-center space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-blue-400 bg-blue-950/80 px-4 py-1.5 rounded-full border border-blue-800/50">
              Comunidad Educativa Integrada
            </span>
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight">
              ¿A quién está destinado el sistema?
            </h2>
            <p className="text-slate-400 text-xs sm:text-sm max-w-xl mx-auto">
              Un espacio de gestión unificado para cada actor clave del establecimiento en Anillaco.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                rol: "Familias / Tutores",
                icon: "👨‍👩‍👧‍👦",
                desc: "Seguimiento académico de sus hijos, visualización de asistencia y contacto directo con la institución.",
                color: "border-blue-500/30 hover:border-blue-500"
              },
              {
                rol: "Alumnos",
                icon: "🎒",
                desc: "Acceso a su legajo digital, constancias de alumno regular, calificaciones y novedades escolares.",
                color: "border-cyan-500/30 hover:border-cyan-500"
              },
              {
                rol: "Personal Administrativo",
                icon: "🏢",
                desc: "Gestión de inscripciones, libro de entrada/salida, control de legajos oficiales y blanqueo de claves.",
                color: "border-indigo-500/30 hover:border-indigo-500"
              },
              {
                rol: "Preceptores",
                icon: "📋",
                desc: "Control diario de asistencia, registro de novedades y seguimiento de trayectorias de los cursos.",
                color: "border-emerald-500/30 hover:border-emerald-500"
              },
              {
                rol: "Docentes",
                icon: "📚",
                desc: "Carga de calificaciones, reportes pedagógicos y comunicación institucional centralizada.",
                color: "border-amber-500/30 hover:border-amber-500"
              }
            ].map((item, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: idx * 0.1 }}
                className={`bg-slate-950/60 p-6 rounded-3xl border ${item.color} transition-all duration-300 hover:-translate-y-1 shadow-xl flex flex-col justify-between space-y-4`}
              >
                <div className="space-y-3">
                  <div className="text-3xl w-12 h-12 rounded-2xl bg-slate-900 flex items-center justify-center border border-slate-800 shadow-inner">
                    {item.icon}
                  </div>
                  <h3 className="font-black text-lg text-white tracking-wide">
                    {item.rol}
                  </h3>
                  <p className="text-slate-400 text-xs sm:text-sm leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>

        </div>
      </section>

      {/* SECCIÓN: Ubicación y Formulario de Contacto */}
      <section id="contacto" className="py-24 px-6 bg-white text-slate-900 border-t border-slate-200">
        <div className="max-w-6xl mx-auto space-y-16">
          
          <div className="text-center space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-blue-600 bg-blue-50 px-4 py-1.5 rounded-full border border-blue-100">
              Canal de Comunicación Oficial
            </span>
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight">
              Ubicación y Contacto Institucional
            </h2>
            <p className="text-slate-600 text-xs sm:text-sm max-w-xl mx-auto">
              Encontranos en Anillaco y comunicate con la secretaría escolar ante cualquier duda o inquietud.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
            
            <div className="space-y-4">
              <div className="bg-slate-50 p-4 rounded-3xl border border-slate-200 shadow-xl space-y-3">
                <div className="flex items-center justify-between px-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700">📍 Colegio Provincial Pbro. Virgilio Carlos Ferreyra</span>
                  <span className="text-[11px] text-slate-500">Anillaco, La Rioja</span>
                </div>
                
                <div className="w-full h-80 sm:h-96 rounded-2xl overflow-hidden border border-slate-200 shadow-inner relative">
                  <iframe
                    title="Ubicación Colegio Anillaco"
                    src="https://maps.google.com/maps?q=-28.808986,-66.940017&z=15&output=embed"
                    className="w-full h-full border-0"
                    allowFullScreen=""
                    loading="lazy"
                  ></iframe>
                </div>

                <div className="p-3 bg-blue-50/60 rounded-2xl border border-blue-100 text-xs text-blue-900 font-medium text-center">
                  Departamento Castro Barros • Provincia de La Rioja
                </div>
              </div>
            </div>

            <div className="bg-slate-50 p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xl space-y-6">
              <div className="space-y-1">
                <h3 className="text-xl font-black text-slate-900">Escribinos</h3>
                <p className="text-xs text-slate-600">
                  Comentanos tus dudas e inquietudes y te responderemos a la brevedad.
                </p>
              </div>

              <form onSubmit={async (e) => {
                e.preventDefault();
                const form = e.target;
                const nombre = form.nombre.value.trim();
                const email = form.email.value.trim();
                const telefono = form.telefono.value.trim();
                const mensaje = form.mensaje.value.trim();

                if (!nombre || !email || !mensaje) {
                  alert("Por favor completá los campos obligatorios (Nombre, Email y Mensaje).");
                  return;
                }

                try {
                  await addDoc(collection(db, "mensajes_contacto"), {
                    nombre,
                    email,
                    telefono,
                    mensaje,
                    estado: "pendiente",
                    fechaEnvio: new Date().toISOString()
                  });
                  alert("¡Mensaje enviado con éxito! Nos pondremos en contacto a la brevedad.");
                  form.reset();
                } catch (error) {
                  console.error("Error al enviar mensaje de contacto:", error);
                  alert("Ocurrió un error al enviar el mensaje. Intentá de nuevo.");
                }
              }} className="space-y-4 text-left">
                
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nombre completo *</label>
                  <input
                    type="text"
                    name="nombre"
                    required
                    placeholder="Ej: Juan Pérez"
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 font-medium text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Email *</label>
                  <input
                    type="email"
                    name="email"
                    required
                    placeholder="tucorreo@example.com"
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 font-medium text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Número telefónico</label>
                  <input
                    type="tel"
                    name="telefono"
                    placeholder="Ej: 3804202030"
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 font-medium text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Mensaje *</label>
                  <textarea
                    name="mensaje"
                    required
                    rows="4"
                    placeholder="Escribí tu consulta aquí..."
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 font-medium text-slate-900 resize-none"
                  ></textarea>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md"
                >
                  Enviar
                </button>
              </form>

            </div>

          </div>

        </div>
      </section>

      {/* FOOTER INSTITUCIONAL */}
      <footer className="bg-slate-950 text-slate-400 border-t border-slate-800 text-xs pt-16 pb-8 px-6">
        <div className="max-w-6xl mx-auto space-y-12">
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            
            <div className="space-y-4 md:col-span-1">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 relative flex items-center justify-center bg-white rounded-full p-1 shadow-sm">
                  <Image 
                    src="/logo.png" 
                    alt="Logo Colegio" 
                    fill 
                    unoptimized
                    className="object-contain" 
                  />
                </div>
                <div>
                  <p className="font-extrabold text-white text-sm">Colegio Provincial</p>
                  <p className="text-[10px] text-blue-400 font-semibold uppercase tracking-wider">Pbro. Virgilio Carlos Ferreyra</p>
                </div>
              </div>
              <p className="text-slate-400 text-xs leading-relaxed">
                Formación técnica y pedagógica al servicio de la juventud y la comunidad de Anillaco, La Rioja.
              </p>
            </div>

            <div className="space-y-3">
              <p className="font-bold text-white uppercase text-[11px] tracking-wider border-b border-slate-800 pb-2">
                Navegación
              </p>
              <ul className="space-y-2 text-slate-400 font-medium">
                <li><a href="#" className="hover:text-blue-400 transition-colors">Inicio</a></li>
                <li><a href="#" className="hover:text-blue-400 transition-colors">Radio Escolar</a></li>
                <li><a href="#" className="hover:text-blue-400 transition-colors">Tutorial de Uso</a></li>
                <li><a href="#" className="hover:text-blue-400 transition-colors">Reseña Histórica</a></li>
                <li><a href="#contacto" className="hover:text-blue-400 transition-colors">Contacto e Informes</a></li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="font-bold text-white uppercase text-[11px] tracking-wider border-b border-slate-800 pb-2">
                Ubicación & Domicilio
              </p>
              <ul className="space-y-2 text-slate-400">
                <li className="flex items-start gap-2">
                  <span>📍</span>
                  <span>Anillaco, Dpto. Castro Barros, La Rioja, Argentina</span>
                </li>
                <li className="flex items-center gap-2">
                  <span>📞</span>
                  <span>(0380) 420-2030</span>
                </li>
                <li className="flex items-center gap-2">
                  <span>📧</span>
                  <span className="break-all">colegioanillaco2021@gmail.com</span>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="font-bold text-white uppercase text-[11px] tracking-wider border-b border-slate-800 pb-2">
                Redes Sociales
              </p>
              <p className="text-slate-400 text-xs">
                Seguí las novedades pedagógicas, eventos e institucionales en nuestros canales oficiales:
              </p>
              <div className="flex gap-3 pt-2">
                <a
                  href="https://www.instagram.com/colpvcf/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300 hover:text-white hover:bg-gradient-to-tr hover:from-amber-500 hover:via-rose-500 hover:to-purple-600 hover:border-transparent transition-all shadow-md hover:scale-105"
                  title="Instagram Oficial"
                >
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                  </svg>
                </a>
                <a
                  href="https://www.facebook.com/cspvcf/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300 hover:text-white hover:bg-blue-600 hover:border-transparent transition-all shadow-md hover:scale-105"
                  title="Facebook Oficial"
                >
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M9 8H6v4h3v12h5V12h3.642L18 8h-4V6.333C14 5.374 14.5 5 15.5 5H18V0h-3.808C10.592 0 9 1.583 9 4.615V8z"/>
                  </svg>
                </a>
              </div>
            </div>

          </div>

          <div className="pt-8 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between text-slate-400 gap-4">
            <div className="space-y-1 text-center sm:text-left">
              <p className="font-semibold text-slate-200">
                Colegio Provincial Presbítero Virgilio Carlos Ferreyra
              </p>
              <p className="text-[11px] text-slate-400">
                Sala de Informática • Anillaco, La Rioja, Argentina
              </p>
            </div>

            <div className="flex items-center gap-4 text-[11px] font-medium">
              <button 
                onClick={() => {
                  const modal = document.getElementById('terms_modal');
                  if (modal) modal.showModal();
                }}
                className="hover:text-blue-400 underline transition-colors"
              >
                Términos y Privacidad
              </button>
              <span>•</span>
              <span className="font-mono text-slate-400">v1.0.0</span>
            </div>
          </div>

          <p className="text-center text-[10px] text-slate-400 font-mono">
            © 2026 — Plataforma Digital de Gestión Educativa. Todos los derechos reservados.
          </p>

        </div>
      </footer>

      {/* Modal de Inicio de Sesión Modular */}
      <LoginModal />

      {/* Modal de cookie*/}
      <CookieBanner />

    </div>
    
  );
}