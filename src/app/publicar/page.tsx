'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { LocationPicker } from '@/components/location/location-picker';
import {
  RentalRequirementsFields,
  EMPTY_REQUIREMENTS,
  requirementsToInput,
} from '@/components/properties/rental-requirements-fields';
import Link from 'next/link';
import Image from 'next/image';
import {
  Upload,
  CheckCircle,
  Building,
  DollarSign,
  Image as ImageIcon,
  Check,
  Sparkles,
  X,
  Loader2,
  UserCheck,
  Building2,
  Lock,
} from 'lucide-react';
import { Provincia, Localidad, Barrio, Profile } from '@/types/database';
import { getProvincias, getLocalidades, getBarrios } from '@/actions/locations';
import { createProperty } from '@/actions/properties';
import { calculateMaxPhotos, filterValidImages, buildStoragePath } from '@/lib/photo-limits';
import { TIPOS_INMUEBLE_LABELS } from '@/lib/validations/property';
import { getCurrentUser } from '@/actions/auth';
import { createClient } from '@/lib/supabase/client';

export default function PublicarPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Estado de Autenticación
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [currentProfile, setCurrentProfile] = useState<Profile | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Paso actual (1: Ubicación, 2: Características y Precios, 3: Fotos y Confirmación)
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [newPropertyId, setNewPropertyId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Datos geográficos
  const [provincias, setProvincias] = useState<Provincia[]>([]);
  const [localidades, setLocalidades] = useState<Localidad[]>([]);
  const [barrios, setBarrios] = useState<Barrio[]>([]);

  // Estado de Fotos
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [uploadProgress, setUploadProgress] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);

  // Form State (Solo datos del inmueble, los datos del anunciante provienen del perfil autenticado)
  const [requisitos, setRequisitos] = useState(EMPTY_REQUIREMENTS);
  const [formData, setFormData] = useState({
    provinciaId: '',
    localidadId: '',
    barrioId: '',
    direccionCalle: '',
    latitud: null as number | null,
    longitud: null as number | null,
    mostrarDireccionExacta: false,
    titulo: '',
    descripcion: '',
    tipoInmueble: 'departamento',
    ambientes: 2,
    dormitorios: 1,
    banos: 1,
    cochera: false,
    terrazaBalcon: false,
    patio: false,
    aceptaMascotas: false,
    aireAcondicionado: false,
    pileta: false,
    precioMensual: '',
    expensasIncluidas: true,
    expensasMonto: '',
  });

  // "Localidad, Provincia" elegida: centra el mapa y mejora las sugerencias de direcciones
  const locationContext = [
    localidades.find((l) => String(l.id) === formData.localidadId)?.nombre,
    provincias.find((p) => String(p.id) === formData.provinciaId)?.nombre,
  ]
    .filter(Boolean)
    .join(', ');

  // 1. Verificar sesión del usuario
  useEffect(() => {
    async function checkAuth() {
      try {
        const { user, profile } = await getCurrentUser();
        setCurrentUser(user);
        setCurrentProfile(profile);

        // Si es el Administrador, no publica inmuebles: redirigir a su panel
        const isAdmin =
          profile?.es_admin === true || (profile?.tipo_anunciante as string) === 'admin';

        if (isAdmin) {
          router.replace('/admin');
          return;
        }
      } catch (err) {
        console.error(err);
      } finally {
        setCheckingAuth(false);
      }
    }
    checkAuth();
  }, [router]);

  // 2. Cargar Provincias
  useEffect(() => {
    async function initGeo() {
      const provs = await getProvincias();
      setProvincias(provs);
      if (provs.length > 0) {
        setFormData((prev) => ({ ...prev, provinciaId: provs[0].id.toString() }));
      }
    }
    initGeo();
  }, []);

  // 3. Cargar Localidades al cambiar Provincia
  useEffect(() => {
    if (!formData.provinciaId) return;
    async function loadLocs() {
      const locs = await getLocalidades(Number(formData.provinciaId));
      setLocalidades(locs);
      if (locs.length > 0) {
        setFormData((prev) => ({ ...prev, localidadId: locs[0].id.toString() }));
      }
    }
    loadLocs();
  }, [formData.provinciaId]);

  // 4. Cargar Barrios al cambiar Localidad
  useEffect(() => {
    if (!formData.localidadId) return;
    async function loadBars() {
      const bars = await getBarrios(Number(formData.localidadId));
      setBarrios(bars);
      if (bars.length > 0) {
        setFormData((prev) => ({ ...prev, barrioId: bars[0].id.toString() }));
      } else {
        setFormData((prev) => ({ ...prev, barrioId: '' }));
      }
    }
    loadBars();
  }, [formData.localidadId]);

  // Cálculo dinámico de cupo de fotos según ambientes, cochera, terraza, etc.
  const photoLimit = calculateMaxPhotos({
    ambientes: formData.ambientes,
    cochera: formData.cochera,
    terrazaBalcon: formData.terrazaBalcon,
    patio: formData.patio,
    pileta: formData.pileta,
  });

  // Manejo de Fotos Locales con validación estricta de cupo
  const addFiles = (incoming: FileList | File[]) => {
    const { valid: files, error: fileError } = filterValidImages(Array.from(incoming));
    setErrorMessage(fileError || null);
    if (files.length === 0) return;
    const availableSlots = photoLimit.maxPhotos - selectedFiles.length;

    if (availableSlots <= 0) {
      setErrorMessage(`Has alcanzado el límite máximo de ${photoLimit.maxPhotos} fotos para las características de este inmueble.`);
      return;
    }

    const filesToAdd = files.slice(0, availableSlots);
    if (files.length > availableSlots) {
      setErrorMessage(`Solo se agregaron ${availableSlots} foto(s) para no exceder el cupo máximo permitido (${photoLimit.maxPhotos} fotos).`);
    }

    setSelectedFiles((prev) => [...prev, ...filesToAdd]);
    const newPreviews = filesToAdd.map((file) => URL.createObjectURL(file));
    setPreviewUrls((prev) => [...prev, ...newPreviews]);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const files = Array.from(e.target.files);
    e.target.value = '';
    addFiles(files);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    // Ignorar si el puntero pasa a un elemento hijo de la zona
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      addFiles(e.dataTransfer.files);
    }
  };

  const removePhoto = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    setPreviewUrls((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(null);

    try {
      const supabase = createClient();
      const uploadedUrls: string[] = [];

      // 1. Subir fotos a Supabase Storage
      if (selectedFiles.length > 0) {
        setUploadProgress(`Subiendo 1 de ${selectedFiles.length} fotos a Supabase Storage...`);
        for (let i = 0; i < selectedFiles.length; i++) {
          const file = selectedFiles[i];
          setUploadProgress(`Subiendo foto ${i + 1} de ${selectedFiles.length}...`);

          const fileName = buildStoragePath(currentUser.id, file, i);

          const { error: uploadError } = await supabase.storage
            .from('properties')
            .upload(fileName, file, {
              cacheControl: '3600',
              upsert: false,
            });

          if (uploadError) {
            console.error(`Error al subir imagen ${file.name}:`, uploadError);
            throw new Error(`Error en Storage: ${uploadError.message}. Verificá los permisos del bucket 'properties'.`);
          } else {
            const { data: { publicUrl } } = supabase.storage
              .from('properties')
              .getPublicUrl(fileName);
            uploadedUrls.push(publicUrl);
          }
        }
      }

      setUploadProgress('Guardando aviso en Supabase...');

      // 2. Guardar propiedad en Supabase asociada al usuario autenticado
      const res = await createProperty({
        provinciaId: Number(formData.provinciaId),
        localidadId: Number(formData.localidadId),
        barrioId: formData.barrioId ? Number(formData.barrioId) : null,
        direccionCalle: formData.direccionCalle || undefined,
        latitud: formData.latitud,
        longitud: formData.longitud,
        mostrarDireccionExacta: formData.mostrarDireccionExacta,
        titulo: formData.titulo,
        descripcion: formData.descripcion,
        tipoInmueble: formData.tipoInmueble,
        ambientes: Number(formData.ambientes),
        dormitorios: Number(formData.dormitorios),
        banos: Number(formData.banos),
        cochera: formData.cochera,
        terrazaBalcon: formData.terrazaBalcon,
        patio: formData.patio,
        aceptaMascotas: formData.aceptaMascotas,
        aireAcondicionado: formData.aireAcondicionado,
        pileta: formData.pileta,
        precioMensual: Number(formData.precioMensual),
        expensasIncluidas: formData.expensasIncluidas,
        expensasMonto: formData.expensasIncluidas ? 0 : Number(formData.expensasMonto || 0),
        ...requirementsToInput(requisitos),
        fotosUrls: uploadedUrls,
      });

      if (!res.success) {
        throw new Error(res.error || 'Ocurrió un error al guardar la propiedad');
      }

      setNewPropertyId(res.propertyId || null);
      setSuccess(true);
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Error al procesar la publicación.');
    } finally {
      setLoading(false);
      setUploadProgress('');
    }
  };

  // Estado de carga inicial de sesión
  if (checkingAuth) {
    return (
      <div className="max-w-md mx-auto py-24 text-center space-y-4">
        <Loader2 className="w-8 h-8 text-orange-600 animate-spin mx-auto" />
        <p className="text-sm font-semibold text-slate-500">Verificando cuenta de anunciante...</p>
      </div>
    );
  }

  // Si NO está autenticado, solicitar registro / login una sola vez
  if (!currentUser) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-6">
        <div className="w-16 h-16 bg-orange-100 text-orange-600 rounded-3xl flex items-center justify-center mx-auto shadow-sm">
          <Lock className="w-8 h-8" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Ingresá como Anunciante
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Para publicar en <span className="font-bold text-slate-900">Alquila<span className="text-orange-600">NEA</span></span> necesitás registrarte gratis. Cargás tus datos de contacto una sola vez y no tendrás que volver a escribirlos en cada aviso.
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row justify-center gap-3">
          <Link
            href="/login?redirectTo=/publicar"
            className="w-full sm:w-auto px-6 py-3.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold text-sm shadow-md transition"
          >
            Registrarme Gratis o Iniciar Sesión
          </Link>
          <Link
            href="/propiedades"
            className="w-full sm:w-auto px-6 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold text-sm transition"
          >
            Explorar Alquileres
          </Link>
        </div>
      </div>
    );
  }

  // Pantalla de éxito tras publicar
  if (success) {
    return (
      <div role="status" className="max-w-xl mx-auto px-4 py-16 text-center space-y-6">
        <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto">
          <CheckCircle className="w-10 h-10" aria-hidden="true" />
        </div>
        <h2 className="text-3xl font-extrabold text-slate-900">
          ¡Aviso Publicado con Éxito!
        </h2>
        <p className="text-slate-600 text-sm">
          Tu propiedad ya se encuentra activa en el catálogo de AlquilaNEA y vinculada a tu cuenta de anunciante ({currentProfile?.nombre_completo}).
        </p>
        <div className="pt-4 flex justify-center gap-3">
          {newPropertyId ? (
            <button
              onClick={() => router.push(`/propiedad/${newPropertyId}`)}
              className="px-6 py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-semibold text-sm shadow-sm transition"
            >
              Ver mi aviso publicado
            </button>
          ) : (
            <button
              onClick={() => router.push('/propiedades')}
              className="px-6 py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-semibold text-sm shadow-sm transition"
            >
              Ir al catálogo
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      {/* Banner de Perfil Autenticado Activo */}
      <div className="bg-gradient-to-r from-blue-900 to-slate-900 rounded-2xl p-4 text-white shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-white shrink-0">
            {currentProfile?.tipo_anunciante === 'inmobiliaria' ? (
              <Building2 className="w-5 h-5 text-blue-300" aria-hidden="true" />
            ) : (
              <UserCheck className="w-5 h-5 text-orange-400" aria-hidden="true" />
            )}
          </div>
          <div>
            <div className="text-xs text-slate-300">Publicando como:</div>
            <div className="text-sm font-bold text-white flex items-center gap-2">
              <span>{currentProfile?.nombre_inmobiliaria || currentProfile?.nombre_completo}</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/20 capitalize">
                {currentProfile?.tipo_anunciante === 'inmobiliaria' ? 'Inmobiliaria' : 'Dueño Directo'}
              </span>
            </div>
          </div>
        </div>
        <div className="text-xs text-slate-300 bg-white/5 px-3 py-1.5 rounded-lg border border-white/10">
          WhatsApp: <span className="font-bold text-white">{currentProfile?.whatsapp}</span>
        </div>
      </div>

      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Publicar Inmueble en Alquila<span className="text-orange-600">NEA</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Completá los datos del inmueble y subí las fotografías. Tus datos de contacto se adjuntan automáticamente.
        </p>
      </div>

      {errorMessage && (
        <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
          {errorMessage}
        </div>
      )}

      {/* Progress Steps (3 Pasos Ágiles) */}
      <div className="flex items-center justify-between relative">
        <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-0.5 bg-slate-200 -z-0"></div>
        {[
          { num: 1, label: 'Ubicación' },
          { num: 2, label: 'Características y Precios' },
          { num: 3, label: 'Fotos y Confirmación' },
        ].map((s) => (
          <div
            key={s.num}
            aria-current={step === s.num ? 'step' : undefined}
            className="relative z-10 flex flex-col items-center bg-slate-50 px-2">
            <div
              className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs transition ${
                step >= s.num
                  ? 'bg-orange-600 text-white shadow-sm'
                  : 'bg-slate-200 text-slate-500'
              }`}
            >
              {step > s.num ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span className="sr-only">{s.num}</span>
                </>
              ) : (
                s.num
              )}
            </div>
            <span className="text-[11px] font-semibold mt-1 text-slate-600 hidden sm:block">
              {s.label}
            </span>
            <span className="sr-only sm:hidden">{s.label}</span>
          </div>
        ))}
      </div>

      {/* Formulario */}
      <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        {/* PASO 1: UBICACIÓN */}
        {step === 1 && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Building className="w-5 h-5 text-orange-600" aria-hidden="true" />
              <span>1. Ubicación Geográfica</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="publicar-provincia" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Provincia *
                </label>
                <select
                  id="publicar-provincia"
                  value={formData.provinciaId}
                  onChange={(e) => setFormData({ ...formData, provinciaId: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-medium"
                >
                  {provincias.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="publicar-localidad" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Localidad / Ciudad *
                </label>
                <select
                  id="publicar-localidad"
                  value={formData.localidadId}
                  onChange={(e) => setFormData({ ...formData, localidadId: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-medium"
                >
                  {localidades.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="publicar-barrio" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Barrio (Opcional)
                </label>
                <select
                  id="publicar-barrio"
                  value={formData.barrioId}
                  onChange={(e) => setFormData({ ...formData, barrioId: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-medium"
                >
                  <option value="">Seleccionar barrio</option>
                  {barrios.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.nombre}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <LocationPicker
              value={{ direccion: formData.direccionCalle, lat: formData.latitud, lng: formData.longitud }}
              onChange={(loc) =>
                setFormData((prev) => ({ ...prev, direccionCalle: loc.direccion, latitud: loc.lat, longitud: loc.lng }))
              }
              exacta={formData.mostrarDireccionExacta}
              onExactaChange={(exacta) => setFormData((prev) => ({ ...prev, mostrarDireccionExacta: exacta }))}
              contextLabel={locationContext}
            />

            <div className="flex justify-end pt-4">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-6 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-sm font-bold shadow-sm transition"
              >
                Continuar a Características →
              </button>
            </div>
          </div>
        )}

        {/* PASO 2: CARACTERÍSTICAS Y PRECIOS */}
        {step === 2 && (
          <div className="space-y-5">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-orange-600" aria-hidden="true" />
              <span>2. Características y Precios</span>
            </h3>

            <div>
              <label htmlFor="publicar-titulo" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Título del Aviso *
              </label>
              <input
                id="publicar-titulo"
                type="text"
                required
                placeholder="Ej: Departamento 2 ambientes luminoso en Camba Cuá"
                value={formData.titulo}
                maxLength={160}
                onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="publicar-tipo" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Tipo de Inmueble
                </label>
                <select
                  id="publicar-tipo"
                  value={formData.tipoInmueble}
                  onChange={(e) => setFormData({ ...formData, tipoInmueble: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm capitalize"
                >
                  {Object.entries(TIPOS_INMUEBLE_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="publicar-ambientes" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Ambientes
                </label>
                <input
                  id="publicar-ambientes"
                  type="number"
                  min="1"
                  max="10"
                  value={formData.ambientes}
                  onChange={(e) => setFormData({ ...formData, ambientes: Number(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="publicar-banos" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Baños
                </label>
                <input
                  id="publicar-banos"
                  type="number"
                  min="1"
                  max="5"
                  value={formData.banos}
                  onChange={(e) => setFormData({ ...formData, banos: Number(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            {/* PRECIO Y EXPENSAS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200">
              <div>
                <label htmlFor="publicar-precio" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Precio Alquiler Mensual (ARS) *
                </label>
                <input
                  id="publicar-precio"
                  type="number"
                  required
                  placeholder="350000"
                  value={formData.precioMensual}
                max={1000000000}
                  onChange={(e) => setFormData({ ...formData, precioMensual: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-bold text-slate-900"
                />
              </div>

              <fieldset className="border-0 p-0 m-0 min-w-0">
                <legend className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 p-0">
                  Situación de Expensas
                </legend>
                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.expensasIncluidas}
                      onChange={(e) => setFormData({ ...formData, expensasIncluidas: e.target.checked })}
                      className="rounded text-orange-600"
                    />
                    <span>Expensas ya incluidas en el precio</span>
                  </label>
                  {!formData.expensasIncluidas && (
                    <input
                      type="number"
                      aria-label="Monto de expensas extra (ARS)"
                      placeholder="Monto de expensas extra (ARS)"
                      value={formData.expensasMonto}
                max={100000000}
                      onChange={(e) => setFormData({ ...formData, expensasMonto: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs"
                    />
                  )}
                </div>
              </fieldset>
            </div>

            {/* REQUISITOS DEL ALQUILER */}
            <section className="space-y-3 pt-2 border-t border-slate-100" aria-labelledby="requisitos-titulo">
              <h3 id="requisitos-titulo" className="text-sm font-bold text-slate-900 pt-3">Requisitos del alquiler</h3>
              <RentalRequirementsFields value={requisitos} onChange={setRequisitos} />
            </section>

            {/* AMENITIES */}
            <fieldset className="border-0 p-0 m-0 min-w-0">
              <legend className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 p-0">
                Amenities y Comodidades
              </legend>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-medium text-slate-700">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.cochera}
                    onChange={(e) => setFormData({ ...formData, cochera: e.target.checked })}
                    className="rounded text-orange-600"
                  />
                  <span>Cochera / Garage</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.terrazaBalcon}
                    onChange={(e) => setFormData({ ...formData, terrazaBalcon: e.target.checked })}
                    className="rounded text-orange-600"
                  />
                  <span>Balcón / Terraza</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.patio}
                    onChange={(e) => setFormData({ ...formData, patio: e.target.checked })}
                    className="rounded text-orange-600"
                  />
                  <span>Patio / Jardín</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.aceptaMascotas}
                    onChange={(e) => setFormData({ ...formData, aceptaMascotas: e.target.checked })}
                    className="rounded text-orange-600"
                  />
                  <span>Acepta Mascotas</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.aireAcondicionado}
                    onChange={(e) => setFormData({ ...formData, aireAcondicionado: e.target.checked })}
                    className="rounded text-orange-600"
                  />
                  <span>Aire Acondicionado</span>
                </label>
              </div>
            </fieldset>

            <div>
              <label htmlFor="publicar-descripcion" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Descripción Completa *
              </label>
              <textarea
                id="publicar-descripcion"
                rows={4}
                required
                placeholder="Describí los detalles del inmueble, requisitos de ingreso, condiciones del contrato..."
                value={formData.descripcion}
                maxLength={3000}
                onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              ></textarea>
            </div>

            <div className="flex justify-between pt-4">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-5 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600"
              >
                ← Volver
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-6 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-sm font-bold shadow-sm transition"
              >
                Continuar a Fotos y Confirmación →
              </button>
            </div>
          </div>
        )}

        {/* PASO 3: FOTOS Y CONFIRMACIÓN */}
        {step === 3 && (
          <div className="space-y-6">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-orange-600" aria-hidden="true" />
              <span>3. Fotografías del Inmueble</span>
            </h3>

            {/* CUPO DINÁMICO DE FOTOS SEGÚN CARACTERÍSTICAS */}
            <div className="p-4 bg-orange-50 border border-orange-200 rounded-2xl space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-xs font-bold text-orange-950 uppercase tracking-wider">
                  Cupo de Fotos para este Inmueble
                </span>
                <span className="px-3 py-1 bg-orange-600 text-white rounded-lg text-xs font-black shadow-xs self-start sm:self-auto">
                  {selectedFiles.length} de {photoLimit.maxPhotos} fotos (máx. 10)
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold text-orange-800">
                {photoLimit.breakdown.map((item, i) => (
                  <span key={i} className="px-2 py-0.5 bg-white rounded-md border border-orange-200">
                    {item}
                  </span>
                ))}
              </div>
            </div>

            {/* ZONA DE SUBIDA REAL DE FOTOS */}
            <div>
              <input
                ref={fileInputRef}
                id="publicar-fotos"
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />

              <div
                role="button"
                tabIndex={0}
                aria-label="Seleccionar fotos del inmueble (también podés arrastrarlas aquí)"
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 ${
                  isDragging
                    ? 'border-orange-500 bg-orange-50'
                    : 'border-slate-300 hover:border-orange-500 bg-slate-50/50'
                }`}
              >
                <Upload className="w-10 h-10 text-slate-400 mx-auto mb-2" aria-hidden="true" />
                <p className="text-sm font-bold text-slate-800">
                  Hacé clic para seleccionar o arrastrá fotos del inmueble
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Formatos JPG, PNG o WebP. Se suben directamente a Supabase Storage.
                </p>
              </div>

              {/* Previsualización de imágenes seleccionadas */}
              {previewUrls.length > 0 && (
                <div className="mt-4 grid grid-cols-3 sm:grid-cols-4 gap-3">
                  {previewUrls.map((url, idx) => (
                    <div
                      key={idx}
                      className="relative aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 shadow-sm bg-slate-100 group"
                    >
                      <Image
                        src={url}
                        alt={`Vista previa de la foto ${idx + 1}`}
                        fill
                        className="object-cover"
                      />
                      {idx === 0 && (
                        <span className="absolute bottom-1.5 left-1.5 bg-black/70 text-white text-[10px] font-semibold px-2 py-0.5 rounded">
                          Portada
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removePhoto(idx);
                        }}
                        aria-label={`Quitar foto ${idx + 1}`}
                        className="absolute top-1.5 right-1.5 bg-red-600 hover:bg-red-700 text-white rounded-full p-1 opacity-90 transition"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-between items-center pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-5 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600"
              >
                ← Volver
              </button>

              <div className="flex items-center gap-3">
                {uploadProgress && (
                  <span role="status" className="text-xs text-orange-700 font-semibold flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    {uploadProgress}
                  </span>
                )}
                <button
                  type="submit"
                  disabled={loading}
                  className="px-8 py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-sm font-bold shadow-md transition disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                  <span>{loading ? 'Publicando...' : 'Confirmar y Publicar Aviso'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
