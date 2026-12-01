// src/app/components/modales/LoginModal.jsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { autenticarUsuario, solicitarBlanqueoClave, actualizarPasswordObligatoria } from "@/services/authService";

export default function LoginModal() {
  const [dniInput, setDniInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [errorLogin, setErrorLogin] = useState("");

  // Control de vistas internas del modal
  const [modo, setModo] = useState("login"); // "login" | "olvide" | "cambio_clave"
  const [usuarioTemporal, setUsuarioTemporal] = useState(null);
  
  // Estados secundarios
  const [dniOlvido, setDniOlvido] = useState("");
  const [mensajeOlvido, setMensajeOlvido] = useState("");
  const [nuevaPassword, setNuevaPassword] = useState("");
  const [confirmarPassword, setConfirmarPassword] = useState("");
  const [errorCambioClave, setErrorCambioClave] = useState("");

  const router = useRouter();

  const cerrarModal = () => {
    const modal = document.getElementById("login_modal");
    if (modal) modal.close();
    setModo("login");
    setErrorLogin("");
    setPasswordInput("");
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setCargando(true);
    setErrorLogin("");

    try {
      const resultado = await autenticarUsuario(dniInput, passwordInput);

      if (resultado.requiereCambioClave) {
        setUsuarioTemporal(resultado);
        setModo("cambio_clave");
        setCargando(false);
        return;
      }


      const objetoSesion = {
  dni: resultado.dni,
  rol: resultado.data.rol || "alumno",
  nombre: resultado.data.nombre || "",
  apellido: resultado.data.apellido || "",
  nombreCompleto: `${resultado.data.apellido || ""}, ${resultado.data.nombre || ""}`.trim(),
};

      // Guardar sesión en localStorage
      localStorage.setItem("dni", resultado.dni);
      localStorage.setItem("rol", resultado.data.rol || "alumno");
      localStorage.setItem("nombreUsuario", `${resultado.data.apellido || ""}, ${resultado.data.nombre || ""}`);
      localStorage.setItem("usuario_sesion", JSON.stringify(objetoSesion));

      setCargando(false);
      cerrarModal();
      router.push("/dashboard");

    } catch (error) {
      setErrorLogin(error.message);
      setCargando(false);
    }
  };

  const handleBlanqueoSubmit = async (e) => {
    e.preventDefault();
    setCargando(true);
    setMensajeOlvido("");

    try {
      await solicitarBlanqueoClave(dniOlvido);
      setMensajeOlvido("Solicitud enviada a Secretaría. Su clave será blanqueada a su DNI inicial.");
    } catch (error) {
      setMensajeOlvido(error.message);
    } finally {
      setCargando(false);
    }
  };

  const handleCambioClaveSubmit = async (e) => {
    e.preventDefault();
    setErrorCambioClave("");

    if (nuevaPassword !== confirmarPassword) {
      setErrorCambioClave("Las contraseñas no coinciden.");
      return;
    }

    setCargando(true);
    try {
      await actualizarPasswordObligatoria(usuarioTemporal.docRef, nuevaPassword);
      alert("✅ Contraseña actualizada con éxito. Inicie sesión nuevamente.");
      setModo("login");
      setPasswordInput("");
    } catch (error) {
      setErrorCambioClave(error.message);
    } finally {
      setCargando(false);
    }
  };

  return (
    <dialog id="login_modal" className="modal modal-bottom sm:modal-middle">
      <div className="modal-box bg-white text-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-200 max-w-md w-full relative">
        
        {/* Botón de cierre superior */}
        <button 
          type="button" 
          onClick={cerrarModal}
          className="btn btn-sm btn-circle btn-ghost absolute right-4 top-4 text-slate-400 hover:text-slate-700"
        >
          ✕
        </button>

        <div className="space-y-6">
          
          {/* Logo e Identidad Institucional */}
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="flex items-center gap-3 select-none">
              <div className="w-12 h-12 rounded-xl border-2 border-[#1e3a8a] flex items-center justify-center text-[#1e3a8a] font-black text-xl bg-blue-50/50">
                VCF
              </div>
              <div className="flex flex-col text-left">
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl sm:text-3xl font-black text-[#1e3a8a] tracking-tight">Portal</span>
                  <span className="text-2xl sm:text-3xl font-light text-[#23b3e8]">Escolar</span>
                </div>
                <span className="text-[10px] font-bold text-slate-500 tracking-wider uppercase -mt-1">
                  Colegio Presbítero V. C. Ferreyra
                </span>
              </div>
            </div>
            <p className="text-xs text-slate-500 max-w-xs">
              {modo === "login" && "Ingresá tus credenciales institucionales para acceder a la plataforma."}
              {modo === "olvide" && "Recuperación de credenciales por solicitud administrativa."}
              {modo === "cambio_clave" && "Por seguridad, define una clave personal para tu cuenta."}
            </p>
          </div>

          {/* VISTA 1: LOGIN */}
          {modo === "login" && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              
              <div className="space-y-1 text-left">
                <label className="block text-xs font-semibold text-[#1e3a8a]">DNI / CUIL *</label>
                <input
                  type="text"
                  placeholder="Ingrese su DNI o CUIL"
                  value={dniInput}
                  onChange={(e) => setDniInput(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 bg-white border border-[#23b3e8] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] text-slate-800"
                />
              </div>

              <div className="space-y-1 text-left relative">
                <label className="block text-xs font-semibold text-slate-700">Contraseña *</label>
                <div className="relative">
                  <input
                    type={mostrarPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] text-slate-800 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setMostrarPassword(!mostrarPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                  >
                    {mostrarPassword ? "👁️" : "🙈"}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs font-medium pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-slate-700 hover:text-slate-900">
                  <input type="checkbox" className="checkbox checkbox-xs rounded border-slate-300 text-[#1e3a8a]" />
                  Recordarme
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setDniOlvido(dniInput);
                    setMensajeOlvido("");
                    setModo("olvide");
                  }}
                  className="text-slate-800 hover:text-[#1e3a8a] font-medium transition-colors"
                >
                  Olvidé mi contraseña
                </button>
              </div>

              {errorLogin && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600 font-medium text-center">
                  ⚠️ {errorLogin}
                </div>
              )}

              <button
                type="submit"
                disabled={cargando}
                className="w-full py-3 bg-[#1e3a8a] hover:bg-[#152a65] text-white font-bold uppercase tracking-wider text-xs rounded-xl transition-all shadow-md mt-2 cursor-pointer"
              >
                {cargando ? "Verificando..." : "Iniciar Sesión"}
              </button>
            </form>
          )}

          {/* VISTA 2: OLVIDÉ MI CONTRASEÑA */}
          {modo === "olvide" && (
            <form onSubmit={handleBlanqueoSubmit} className="space-y-4 text-left">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">DNI *</label>
                <input
                  type="text"
                  placeholder="Ingrese su DNI"
                  value={dniOlvido}
                  onChange={(e) => setDniOlvido(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] text-slate-800"
                />
              </div>

              {mensajeOlvido && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-[#1e3a8a]">
                  ℹ️ {mensajeOlvido}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModo("login")}
                  className="w-1/2 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-all"
                >
                  Volver
                </button>
                <button
                  type="submit"
                  disabled={cargando}
                  className="w-1/2 py-2.5 bg-[#1e3a8a] hover:bg-[#152a65] text-white font-semibold text-xs rounded-xl transition-all shadow-sm"
                >
                  {cargando ? "Enviando..." : "Solicitar"}
                </button>
              </div>
            </form>
          )}

          {/* VISTA 3: CAMBIO OBLIGATORIO DE CLAVE */}
          {modo === "cambio_clave" && (
            <form onSubmit={handleCambioClaveSubmit} className="space-y-3 text-left">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">Nueva Contraseña *</label>
                <input
                  type="password"
                  placeholder="Mínimo 6 caracteres"
                  value={nuevaPassword}
                  onChange={(e) => setNuevaPassword(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] text-slate-800"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">Confirmar Contraseña *</label>
                <input
                  type="password"
                  placeholder="Repita la contraseña"
                  value={confirmarPassword}
                  onChange={(e) => setConfirmarPassword(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] text-slate-800"
                />
              </div>

              {errorCambioClave && (
                <div className="p-2.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600 font-medium">
                  ⚠️ {errorCambioClave}
                </div>
              )}

              <button
                type="submit"
                disabled={cargando}
                className="w-full py-3 bg-[#1e3a8a] hover:bg-[#152a65] text-white font-bold text-xs rounded-xl transition-all shadow-sm mt-3"
              >
                {cargando ? "Guardando..." : "Guardar y Continuar"}
              </button>
            </form>
          )}

        </div>
      </div>
      
      {/* Fondo oscuro para cerrar al hacer clic afuera */}
      <form method="dialog" className="modal-backdrop">
        <button onClick={cerrarModal}>cerrar</button>
      </form>
    </dialog>
  );
}