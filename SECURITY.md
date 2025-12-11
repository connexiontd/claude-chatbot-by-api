# Security Policy

## Reporting a Vulnerability

Si encuentras una vulnerabilidad de seguridad, por favor repórtala de manera responsable.

### Cómo Reportar

1. **NO** abras un issue público
2. Contacta a través de GitHub Security
3. Incluye:
   - Descripción de la vulnerabilidad
   - Pasos para reproducir
   - Impacto potencial
   - Sugerencias de solución

## Mejores Prácticas de Seguridad

### Para Usuarios

1. **Protege tu API Key**
   - NUNCA la compartas públicamente
   - NUNCA la commitees en Git
   - Usa variables de entorno

2. **Archivo .env**
   ```bash
   # ✅ CORRECTO
   cp .env.example .env
   # Edita .env con tu API key real
   
   # ❌ INCORRECTO
   git add .env  # NUNCA HAGAS ESTO
   ```

3. **Revisa permisos**
   - Usa API keys con permisos mínimos necesarios
   - Rota tus keys regularmente

### Para Desarrolladores

1. **NO commitees datos sensibles**
   - API keys
   - Tokens
   - Credenciales
   - Datos de usuarios

2. **Usa .env.example**
   ```env
   # .env.example (SÍ commitear)
   VITE_CLAUDE_API_KEY=your-api-key-here
   PORT=3000
   ```

3. **Verifica antes de commit**
   ```bash
   # Revisar archivos staged
   git status
   
   # Verificar que .env está ignorado
   git check-ignore -v .env
   ```

## Variables de Entorno

### Requeridas

- `VITE_CLAUDE_API_KEY`: Tu API key de Claude (Anthropic)

### Opcionales

- `PORT`: Puerto del servidor (default: 3000)
- `NODE_ENV`: Entorno (development/production)

## Almacenamiento de Datos

### LocalStorage

Este chatbot almacena conversaciones en el navegador:
- ✅ Los datos NO se envían a servidores externos
- ✅ Solo tú tienes acceso a tus conversaciones
- ⚠️ Limpia el navegador = pierdes conversaciones
- 💡 Usa el sistema de backup para guardar conversaciones

### API de Claude

- Las conversaciones se envían a Claude API para procesamiento
- Lee la política de privacidad de Anthropic
- No almacenamos conversaciones en nuestros servidores

## Actualizaciones de Seguridad

Mantén el proyecto actualizado:

```bash
npm update
npm audit
npm audit fix
```

## Recursos

- [Anthropic API Security](https://docs.anthropic.com/claude/docs/security)
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Node.js Security Best Practices](https://nodejs.org/en/docs/guides/security/)

---

**Última actualización**: Diciembre 2025
