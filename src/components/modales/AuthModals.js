// src/components/modales/AuthModals.jsx
"use client";

import { useState } from "react";
import { Input, Button, Modal } from "@heroui/react";
import { useRouter } from "next/navigation";
import { autenticarUsuario, solicitarBlanqueoClave, actualizarPasswordObligatoria } from "@/services/authService";

export default function AuthModals({ isOpen, onClose }) {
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

      // Guardar sesión estructurada en localStorage
      localStorage.setItem("dni", resultado.dni);
      localStorage.setItem("rol", resultado.data.rol || "alumno");
      localStorage.setItem("nombreUsuario", `${resultado.data.apellido || ""}, ${resultado.data.nombre || ""}`);

      // Redirigir al Dashboard Único por roles
      setCargando(false);
      onClose();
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
      setZonasRestauradas();
    } catch (error) {
      setErrorCambioClave(error.message);
    } finally {
      setCargando(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      backdrop="blur"
      placement="center"
      classNames={{
        backdrop: "bg-slate-900/60 backdrop-blur-sm",
        base: "bg-white text-slate-800 rounded-2xl shadow-2xl overflow-hidden border border-slate-200 max-w-md w-full mx-4"
      }}
    >
      <div className="p-6 sm:p-8 space-y-6">
        
        {/* Cabecera del Modal */}
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="flex items-center gap-3 select-none">
            <div className="w-12 h-12 rounded-md border-2 border-[#1e3a8a] flex items-center justify-center text-[#1e3a8a] font-black text-xl bg-blue-50/50">
              VCF
            </div>
            <div className="flex flex-col text-left">
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-black text-[#1e3a8a] tracking-tight">Portal</span>
                <span className="text-3xl font-light text-[#23b3e8]">Escolar</span>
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
          <form onSubmit={handleLoginSubmit} className="w-full space-y-4">
            <Input
              type="text"
              label="DNI / CUIL *"
              labelPlacement="outside"
              placeholder="Ingrese su DNI o CUIL"
              value={dniInput}
              onValueChange={setDniInput}
              variant="bordered"
              radius="sm"
              isRequired
              classNames={{
                label: "text-xs font-semibold text-[#1e3a8a]",
                input: "text-slate-800 font-normal placeholder:text-slate-400 text-sm",
                inputWrapper: "border-[#23b3e8] hover:border-[#1e3a8a] focus-within:!border-[#1e3a8a] bg-white h-11"
              }}
            />

            <Input
              type={mostrarPassword ? "text" : "password"}
              label="Contraseña *"
              labelPlacement="outside"
              placeholder="••••••••"
              value={passwordInput}
              onValueChange={setPasswordInput}
              variant="bordered"
              radius="sm"
              isRequired
              endContent={
                <button
                  type="button"
                  onClick={() => setMostrarPassword(!mostrarPassword)}
                  className="text-slate-400 hover:text-slate-600 focus:outline-none p-1 text-xs"
                >
                  {mostrarPassword ? "👁️" : "🙈"}
                </button>
              }
              classNames={{
                label: "text-xs font-semibold text-slate-700",
                input: "text-slate-800 font-normal placeholder:text-slate-400 text-sm",
                inputWrapper: "border-slate-400 hover:border-[#1e3a8a] focus-within:!border-[#1e3a8a] bg-white h-11"
              }}
            />

            <div className="flex items-center justify-between text-xs font-medium pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-slate-700 hover:text-slate-900">
                <input type="checkbox" className="w-4 h-4 rounded border-slate-300 text-[#1e3a8a] focus:ring-[#1e3a8a]" />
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
              <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-600 font-medium text-center">
                ⚠️ {errorLogin}
              </div>
            )}

            <Button
              type="submit"
              radius="full"
              isLoading={cargando}
              className={`w-full font-bold uppercase tracking-wider h-11 text-xs transition-all shadow-none mt-3 ${
                dniInput && passwordInput 
                  ? "bg-[#1e3a8a] hover:bg-[#152a65] text-white" 
                  : "bg-slate-200 text-slate-500"
              }`}
            >
              {cargando ? "VERIFICANDO..." : "INICIAR SESIÓN"}
            </Button>
          </form>
        )}

        {/* VISTA 2: OLVIDÉ MI CONTRASEÑA */}
        {modo === "olvide" && (
          <form onSubmit={handleBlanqueoSubmit} className="space-y-4">
            <Input
              type="text"
              label="DNI *"
              labelPlacement="outside"
              placeholder="Ingrese su DNI"
              value={dniOlvido}
              onValueChange={setDniOlvido}
              variant="bordered"
              radius="sm"
              isRequired
              classNames={{
                label: "text-xs font-semibold text-slate-700",
                inputWrapper: "border-slate-300 focus-within:!border-[#1e3a8a] bg-white h-10"
              }}
            />

            {mensajeOlvido && (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs text-[#1e3a8a]">
                ℹ️ {mensajeOlvido}
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <Button
                type="button"
                radius="full"
                onClick={() => setModo("login")}
                className="w-1/2 font-semibold text-xs bg-slate-100 text-slate-700 hover:bg-slate-200 h-9"
              >
                Volver
              </Button>
              <Button
                type="submit"
                radius="full"
                isLoading={cargando}
                className="w-1/2 font-semibold text-xs bg-[#1e3a8a] text-white shadow-sm h-9"
              >
                Solicitar
              </Button>
            </div>
          </form>
        )}

        {/* VISTA 3: CAMBIO OBLIGATORIO DE CLAVE */}
        {modo === "cambio_clave" && (
          <form onSubmit={handleCambioClaveSubmit} className="space-y-3">
            <Input
              type="password"
              label="Nueva Contraseña *"
              labelPlacement="outside"
              placeholder="Mínimo 6 caracteres"
              value={nuevaPassword}
              onValueChange={setNuevaPassword}
              variant="bordered"
              radius="sm"
              isRequired
              classNames={{
                label: "text-xs font-semibold text-slate-700",
                inputWrapper: "border-slate-300 focus-within:!border-[#1e3a8a] bg-white h-10"
              }}
            />

            <Input
              type="password"
              label="Confirmar Contraseña *"
              labelPlacement="outside"
              placeholder="Repita la contraseña"
              value={confirmarPassword}
              onValueChange={setConfirmarPassword}
              variant="bordered"
              radius="sm"
              isRequired
              classNames={{
                label: "text-xs font-semibold text-slate-700",
                inputWrapper: "border-slate-300 focus-within:!border-[#1e3a8a] bg-white h-10"
              }}
            />

            {errorCambioClave && (
              <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-600 font-medium">
                ⚠️ {errorCambioClave}
              </div>
            )}

            <Button
              type="submit"
              radius="full"
              isLoading={cargando}
              className="w-full font-bold text-xs bg-[#1e3a8a] text-white shadow-sm h-10 mt-2"
            >
              {cargando ? "GUARDANDO..." : "GUARDAR Y CONTINUAR"}
            </Button>
          </form>
        )}

      </div>
    </Modal>
  );
}