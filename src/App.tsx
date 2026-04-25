import { useState } from 'react'

interface PayrollData {
  cedula: string;
  nombre: string;
  apellidos: string;
  ingreso: string;
  empleadoCarrera: string;
  asignadoA: string;
  
  tarjetaInfo: string;
  ingresosTotales: string;
  descuentosTotales: string;
  sueldoNeto: string;
  
  detalles: Array<{
    codigo: string;
    descripcion: string;
    ingreso: string;
    descuento: string;
  }>;
}

function App() {
  const [cedula, setCedula] = useState('')
  const [cuenta, setCuenta] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [payrollData, setPayrollData] = useState<PayrollData | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!cedula || !cuenta) {
      setError('Por favor completa ambos campos.')
      return
    }

    setLoading(true)
    setError(null)
    setPayrollData(null)

    try {
      // 1. Fetch the page to get VIEWSTATE and EVENTVALIDATION
      const getResponse = await fetch('/api/minerd/consnomina/ConsRrhhNominas.aspx')
      if (!getResponse.ok) {
        throw new Error(`Error en la conexión inicial: ${getResponse.statusText}`)
      }
      
      const htmlText = await getResponse.text()
      const parser = new DOMParser()
      const doc = parser.parseFromString(htmlText, 'text/html')
      
      const viewState = (doc.getElementById('__VIEWSTATE') as HTMLInputElement)?.value
      const viewStateGenerator = (doc.getElementById('__VIEWSTATEGENERATOR') as HTMLInputElement)?.value
      const eventValidation = (doc.getElementById('__EVENTVALIDATION') as HTMLInputElement)?.value
      
      if (!viewState || !eventValidation) {
        throw new Error('No se pudieron obtener los tokens de seguridad del servidor.')
      }

      // 2. Prepare the form data for POST
      const formData = new URLSearchParams()
      formData.append('__VIEWSTATE', viewState)
      if (viewStateGenerator) formData.append('__VIEWSTATEGENERATOR', viewStateGenerator)
      formData.append('__EVENTVALIDATION', eventValidation)
      formData.append('buspers_cedulan', cedula)
      formData.append('ctapers_cedulan', cuenta)
      formData.append('buscar', 'Buscar')

      // 3. Submit the POST request
      const postResponse = await fetch('/api/minerd/consnomina/ConsRrhhNominas.aspx', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData.toString()
      })

      if (!postResponse.ok) {
        throw new Error(`Error al procesar la consulta: ${postResponse.statusText}`)
      }

      const postHtml = await postResponse.text()
      const postDoc = parser.parseFromString(postHtml, 'text/html')
      
      // 4. Parse the results
      const divTablas = postDoc.getElementById('divTablas')
      if (!divTablas || !postHtml.includes('Resultado de la búsqueda')) {
        // Look for the generic error message or not found
        const errorMsgDiv = postDoc.getElementById('msgError')
        if (errorMsgDiv && errorMsgDiv.textContent?.trim()) {
          throw new Error(errorMsgDiv.textContent.trim())
        } else if (postHtml.includes('No Encontrado!')) {
          throw new Error('Empleado no encontrado. Verifica la cédula y la cuenta.')
        } else {
          throw new Error('No se pudo interpretar la respuesta del servidor.')
        }
      }

      // Extract specific data from the tables
      const tables = divTablas.querySelectorAll('table')
      
      if (tables.length >= 3) {
        // Table 1: Personal Info
        const personalTable = tables[0]
        const personalRows = personalTable.querySelectorAll('tr')
        
        // Table 3: Details
        const detailsTable = tables[2]
        const detailRows = detailsTable.querySelectorAll('tr')
        
        const extractCell = (row: Element, index: number) => {
          return row?.querySelectorAll('td')[index]?.textContent?.trim() || ''
        }

        const parsedData: PayrollData = {
          cedula: extractCell(personalRows[1], 1),
          nombre: extractCell(personalRows[2], 1),
          apellidos: extractCell(personalRows[3], 1),
          ingreso: extractCell(personalRows[4], 1),
          empleadoCarrera: extractCell(personalRows[6], 1),
          asignadoA: extractCell(personalRows[7], 1),
          
          tarjetaInfo: detailsTable.querySelector('b')?.textContent?.trim() || 'Detalle de Tarjeta',
          ingresosTotales: '',
          descuentosTotales: '',
          sueldoNeto: '',
          detalles: []
        }

        // Parse details
        for (let i = 1; i < detailRows.length; i++) {
          const row = detailRows[i]
          const cells = row.querySelectorAll('td')
          
          if (row.classList.contains('bg-verde')) {
            // Totals row
            if (cells.length >= 3 && cells[0].textContent?.includes('Total General')) {
               parsedData.ingresosTotales = cells[1].textContent?.trim() || ''
               parsedData.descuentosTotales = cells[2].textContent?.trim() || ''
               parsedData.sueldoNeto = cells[3].textContent?.trim() || ''
            } else if (cells.length >= 4 && cells[0].textContent?.includes('Tarjeta Totales')) {
               // In case structure is slightly different
               if(!parsedData.ingresosTotales) parsedData.ingresosTotales = cells[1].textContent?.trim() || ''
               if(!parsedData.descuentosTotales) parsedData.descuentosTotales = cells[2].textContent?.trim() || ''
               if(!parsedData.sueldoNeto) parsedData.sueldoNeto = cells[3].textContent?.trim() || ''
            }
          } else if (cells.length >= 4) {
            // Normal detail row
            const codigo = cells[0].textContent?.trim()
            if (codigo) {
              parsedData.detalles.push({
                codigo,
                descripcion: cells[1].textContent?.trim() || '',
                ingreso: cells[2].textContent?.trim() || '',
                descuento: cells[3].textContent?.trim() || ''
              })
            }
          }
        }

        setPayrollData(parsedData)
      } else {
         throw new Error('Estructura de respuesta inesperada.')
      }

    } catch (err: any) {
      console.error(err)
      setError(err.message || 'Ocurrió un error inesperado al realizar la consulta.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="app-container">
      <header>
        <h1 className="header-title">MINERD</h1>
        <p className="header-subtitle">Consulta de Comprobante de Pago</p>
      </header>

      <main>
        <div className="card">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="cedula" className="form-label">Cédula</label>
              <input 
                id="cedula"
                type="text" 
                className="form-input" 
                value={cedula} 
                onChange={e => setCedula(e.target.value)}
                placeholder="Ej. 000-0000000-0"
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="cuenta" className="form-label">Últimos 4 dígitos de la cuenta</label>
              <input 
                id="cuenta"
                type="text" 
                className="form-input" 
                value={cuenta} 
                onChange={e => setCuenta(e.target.value)}
                placeholder="Ej. 1234"
                maxLength={4}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? (
                <><span className="loader"></span> Consultando...</>
              ) : 'Buscar Comprobante'}
            </button>
          </form>
        </div>

        {error && (
          <div className="error-msg">
            <strong>Error:</strong> {error}
          </div>
        )}

        {payrollData && (
          <div className="results-container">
            <div className="card">
              <div className="payroll-section">
                <h3>Información del Empleado</h3>
                <table>
                  <tbody>
                    <tr>
                      <th width="30%">Cédula</th>
                      <td>{payrollData.cedula}</td>
                    </tr>
                    <tr>
                      <th>Nombre</th>
                      <td>{payrollData.nombre} {payrollData.apellidos}</td>
                    </tr>
                    <tr>
                      <th>Fecha de Ingreso</th>
                      <td>{payrollData.ingreso}</td>
                    </tr>
                    <tr>
                      <th>Empleado de Carrera</th>
                      <td>{payrollData.empleadoCarrera}</td>
                    </tr>
                    <tr>
                      <th>Asignado a</th>
                      <td>{payrollData.asignadoA}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="payroll-section">
                <h3>{payrollData.tarjetaInfo}</h3>
                <table>
                  <thead>
                    <tr>
                      <th width="10%">Cód.</th>
                      <th width="50%">Descripción</th>
                      <th className="text-right">Ingresos</th>
                      <th className="text-right">Descuentos</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payrollData.detalles.map((detalle, idx) => (
                      <tr key={idx}>
                        <td>{detalle.codigo}</td>
                        <td>{detalle.descripcion}</td>
                        <td className="text-right">{detalle.ingreso}</td>
                        <td className="text-right">{detalle.descuento}</td>
                      </tr>
                    ))}
                    <tr className="row-total">
                      <td colSpan={2}>Sueldo Neto</td>
                      <td className="text-right">{payrollData.ingresosTotales}</td>
                      <td className="text-right">{payrollData.descuentosTotales}</td>
                    </tr>
                    <tr className="row-total" style={{ borderTop: '2px solid var(--border-color)' }}>
                      <td colSpan={2} style={{ fontSize: '1.1rem' }}>Total Recibido</td>
                      <td colSpan={2} className="text-right" style={{ fontSize: '1.1rem', color: 'var(--primary)' }}>
                        {payrollData.sueldoNeto}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default App
