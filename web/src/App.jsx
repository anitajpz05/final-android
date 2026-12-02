import { NavLink, Route, Routes } from "react-router-dom";
import { useDatos } from "./datos";
import Resumen from "./paginas/Resumen";
import Lotes from "./paginas/Lotes";
import Inventario from "./paginas/Inventario";
import Despachos from "./paginas/Despachos";
import Productores from "./paginas/Productores";
import Catalogo from "./paginas/Catalogo";

const MENU = [
  ["/", "Resumen"], ["/lotes", "Lotes"], ["/inventario", "Inventario"],
  ["/despachos", "Despachos"], ["/productores", "Productores"], ["/catalogo", "Catálogo"],
];

export default function App() {
  const { cargando, error, enVivo, recargar } = useDatos();
  return (
    <div className="app">
      <aside className="lateral">
        <div className="marca">Agro<b>Acopio</b><small>Panel del centro</small></div>
        <nav>
          {MENU.map(([ruta, texto]) => (
            <NavLink key={ruta} to={ruta} end={ruta === "/"}>{texto}</NavLink>
          ))}
        </nav>
        <div className={`vivo ${enVivo ? "si" : "no"}`}>
          <i /> {enVivo ? "Tiempo real activo" : "Sin tiempo real"}
        </div>
      </aside>
      <main className="contenido">
        {error && <p className="aviso aviso-error">{error} <button className="enlace" onClick={recargar}>Reintentar</button></p>}
        {cargando ? <p className="vacio">Cargando datos…</p> : (
          <Routes>
            <Route path="/" element={<Resumen />} />
            <Route path="/lotes" element={<Lotes />} />
            <Route path="/inventario" element={<Inventario />} />
            <Route path="/despachos" element={<Despachos />} />
            <Route path="/productores" element={<Productores />} />
            <Route path="/catalogo" element={<Catalogo />} />
          </Routes>
        )}
      </main>
    </div>
  );
}
