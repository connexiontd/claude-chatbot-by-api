# System Administrator AI - Guía de Usuario

## 🛡️ Descripción

El **System Administrator AI** es una herramienta integrada en Claude Chatbot que te permite administrar y optimizar tu sistema Linux de manera segura usando inteligencia artificial.

## 🚀 Características Principales

- **Análisis de Sistema**: Obtén información sobre el rendimiento, uso de recursos y procesos
- **Diagnóstico Inteligente**: Pregunta "¿Por qué está lento mi PC?" y obtén análisis detallado
- **Ejecución Segura de Comandos**: Ejecuta comandos del sistema con análisis de riesgos
- **Soporte para Sudo**: Ejecuta operaciones que requieren privilegios elevados (con configuración)
- **Optimización de Sistema**: Recibe recomendaciones y aplicar mejoras automáticamente
- **Modo de Alta Seguridad**: Nunca ejecuta comandos peligrosos sin confirmación

## 🔒 Seguridad

### Niveles de Riesgo

El sistema clasifica cada operación en tres niveles:

- **🟢 Low (Bajo)**: Comandos de solo lectura, sin riesgo para el sistema
- **🟡 Medium (Medio)**: Comandos que modifican configuraciones no críticas
- **🔴 High (Alto)**: Comandos que pueden afectar el sistema - **REQUIEREN APROBACIÓN MANUAL**

### Reglas de Seguridad

1. **Nunca ejecuta comandos destructivos sin confirmación explícita**
2. **Siempre explica qué hace cada comando y su impacto**
3. **Analiza riesgos antes de sugerir acciones**
4. **No asume nada - pide clarificación si es necesario**
5. **Bloquea comandos de alto riesgo automáticamente**

## 📍 Cómo Acceder

1. Abre Claude Chatbot
2. Haz clic en el botón **"Herramientas"** en el header
3. Selecciona la pestaña **"System Admin AI"** (icono de escudo 🛡️)

## 💡 Ejemplos de Uso

### 1. Diagnóstico de Rendimiento

```
Pregunta: "¿Por qué está tan lento mi PC?"
```

**El AI analizará:**
- Procesos que consumen más CPU/memoria
- Uso de disco y espacio disponible
- Servicios en segundo plano
- Sugerencias de optimización

### 2. Gestión de Procesos

```
Pregunta: "¿Qué procesos están usando más memoria?"
```

**Ejecutará comandos como:**
- `ps aux --sort=-%mem | head -20`
- `free -h`
- `top -b -n 1 | head -20`

### 3. Espacio en Disco

```
Pregunta: "Revisa el espacio en disco"
```

**Mostrará:**
- Uso de disco por partición
- Directorios más grandes
- Archivos temporales que se pueden limpiar

### 4. Optimización del Sistema

```
Pregunta: "Optimiza el rendimiento de mi sistema"
```

**Puede sugerir:**
- Limpiar caché de paquetes
- Eliminar archivos temporales
- Detener servicios innecesarios
- Optimizar configuraciones

### 5. Análisis de Red

```
Pregunta: "¿Qué puertos están abiertos?"
```

### 6. Actualizaciones del Sistema

```
Pregunta: "¿Hay actualizaciones pendientes?"
```

## ⚙️ Configuración

### Configurar Sudo (Opcional)

Para permitir que el AI ejecute comandos con sudo, agrega tu contraseña al archivo `.env`:

```bash
SUDO_PASSWORD=tu_contraseña_aqui
```

**⚠️ ADVERTENCIA:** Esto almacena tu contraseña en texto plano. Úsalo solo en entornos de desarrollo seguros.

**Alternativa Segura:** Configura sudo sin contraseña para comandos específicos usando `visudo`.

### API Keys Requeridas

El System Admin AI requiere:
- **Claude API Key**: Configurada en Settings del chatbot
- La API key se usa para analizar el sistema y generar recomendaciones

## 🎯 Flujo de Trabajo

```mermaid
graph LR
    A[Usuario hace pregunta] --> B[AI analiza solicitud]
    B --> C[Identifica comandos necesarios]
    C --> D{Análisis de Riesgo}
    D -->|Bajo/Medio| E[Ejecuta comandos]
    D -->|Alto| F[Solicita aprobación]
    E --> G[Muestra resultados]
    F --> H[Usuario aprueba?]
    H -->|Sí| E
    H -->|No| I[Cancela operación]
```

## 📊 Interfaz

### Elementos de la Interfaz

1. **Header**: Título y badge de "High Security Mode"
2. **Info Banner**: Explicación de capacidades
3. **Área de Mensajes**: Conversación con el AI
4. **Secciones Especiales**:
   - 🔒 **Security Analysis**: Análisis de riesgos
   - ℹ️ **Explanation**: Explicación detallada
   - 💻 **Command Results**: Resultados de comandos ejecutados
5. **Input Area**: Campo de texto para preguntas

### Ejemplo de Respuesta

Cuando preguntas algo, el AI responde con:

1. **Explicación**: Qué va a hacer
2. **Análisis de Riesgos**: Nivel de peligro de cada operación
3. **Comandos**: Los comandos que ejecutará
4. **Resultados**: Output de cada comando

## 🛠️ Casos de Uso Avanzados

### Limpieza de Sistema

```
"Limpia archivos innecesarios del sistema"
```

### Monitoreo de Logs

```
"Muéstrame los últimos errores del sistema"
```

### Gestión de Servicios

```
"Lista todos los servicios activos y su estado"
```

### Análisis de Seguridad

```
"Revisa la seguridad de mi sistema"
```

## ❌ Lo que NO puede hacer

Por seguridad, el System Admin AI **NO** ejecutará automáticamente:

- Comandos que eliminen datos (`rm -rf`, `dd`, etc.)
- Modificaciones al bootloader o particiones
- Cambios críticos de red que puedan desconectarte
- Operaciones de formateo o reparticionado
- Instalación/desinstalación de paquetes críticos sin confirmación

## 🐛 Troubleshooting

### "Claude API key not configured"

**Solución**: Ve a Settings en el chatbot y configura tu API key de Claude.

### "Sudo password not configured"

**Solución**:
1. Agrega `SUDO_PASSWORD=tu_contraseña` al archivo `.env`, O
2. Configura sudo sin contraseña para comandos específicos

### Los comandos fallan con timeout

**Solución**: El timeout es de 30 segundos. Pregunta por comandos más específicos o divide en operaciones más pequeñas.

### No puedo acceder a System Admin AI

**Solución**:
1. Verifica que el servidor backend esté corriendo (`node server.js`)
2. Verifica que esté en http://localhost:3001
3. Revisa la consola del navegador para errores

## 📝 Consejos de Uso

1. **Sé específico**: Cuanto más específico seas, mejores resultados obtendrás
2. **Revisa las explicaciones**: Siempre lee qué va a hacer el AI antes de aprobar
3. **Usa el contexto**: El AI recuerda las últimas 10 interacciones
4. **Pregunta antes de actuar**: Si no estás seguro, pregunta primero
5. **Empieza con consultas de solo lectura**: Antes de hacer cambios, analiza el sistema

## 🚀 Próximas Funcionalidades

- [ ] Aprobación manual de comandos de alto riesgo
- [ ] Historial de comandos ejecutados
- [ ] Exportar análisis del sistema
- [ ] Programación de tareas de mantenimiento
- [ ] Notificaciones de problemas detectados
- [ ] Integración con monitoreo en tiempo real

## 🤝 Contribuir

Si encuentras bugs o tienes sugerencias, por favor:
1. Revisa la consola del navegador y logs del servidor
2. Documenta el comportamiento esperado vs actual
3. Incluye los comandos que causaron el problema

---

**Desarrollado con ❤️ usando Claude AI y Node.js**
