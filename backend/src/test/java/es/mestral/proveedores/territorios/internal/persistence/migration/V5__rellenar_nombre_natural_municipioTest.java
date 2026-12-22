package es.mestral.proveedores.territorios.internal.persistence.migration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.HashMap;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.flywaydb.core.api.migration.Context;
import org.junit.jupiter.api.Test;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoMunicipio;
import es.mestral.proveedores.territorios.internal.domain.model.Municipio;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.MunicipioEntity;
import es.mestral.proveedores.territorios.internal.persistence.repository.mapper.MunicipioEntityMapper;

/** Con una conexión simulada. Que Flyway la descubre y la ejecuta en su orden se ve al arrancar la aplicación. */
class V5__rellenar_nombre_natural_municipioTest {

	private static final Pattern INSERT = Pattern
			.compile("^INSERT INTO municipio .* VALUES \\('([0-9]{5})', '((?:''|[^'])*)', '[0-9]{2}'\\);$");

	private final V5__rellenar_nombre_natural_municipio migracion = new V5__rellenar_nombre_natural_municipio();
	private final MunicipioEntityMapper mapper = new MunicipioEntityMapper();

	@Test
	void vaEntreLaQueCreaLaColumnaYLaQueLaHaceObligatoria() {
		assertThat(migracion.getVersion().getVersion()).isEqualTo("5");
		assertThat(getClass().getResource("/db/migration/V4__nombre_natural_municipio.sql")).isNotNull();
		assertThat(getClass().getResource("/db/migration/V6__nombre_unico_municipio.sql")).isNotNull();
	}

	@Test
	void dejaLosMunicipiosOficialesComoSiSeDieranDeAltaAhora() throws IOException, SQLException {
		Map<String, String> oficiales = municipiosOficiales();
		assertThat(oficiales).hasSize(8132);

		Map<String, String> naturales = migrar(oficiales);

		assertThat(naturales).containsOnlyKeys(oficiales.keySet())
				.containsEntry("28127", "Las Rozas de Madrid")
				.containsEntry("25156", "Os de Balaguer");
		oficiales.forEach((codigo, nombreIne) -> {
			MunicipioEntity nuevo = mapper.toEntity(
					new Municipio(new CodigoMunicipio(codigo), naturales.get(codigo)), null);
			assertThat(nuevo.getNombre()).as(codigo).isEqualTo(nombreIne);
			assertThat(nuevo.getNombreNatural()).as(codigo).isEqualTo(naturales.get(codigo));
		});
	}

	/** Ejecuta la migración sobre esas filas y devuelve el nombre natural que guarda para cada código. */
	private Map<String, String> migrar(Map<String, String> nombresIne) throws SQLException {
		Context context = mock();
		Connection conexion = mock();
		Statement consulta = mock();
		ResultSet filas = mock();
		PreparedStatement cambio = mock();
		when(context.getConnection()).thenReturn(conexion);
		when(conexion.createStatement()).thenReturn(consulta);
		when(consulta.executeQuery(anyString())).thenReturn(filas);
		when(conexion.prepareStatement(anyString())).thenReturn(cambio);

		Iterator<Map.Entry<String, String>> pendientes = nombresIne.entrySet().iterator();
		Map<String, String> fila = new HashMap<>();
		when(filas.next()).thenAnswer(llamada -> {
			if (!pendientes.hasNext()) {
				return false;
			}
			Map.Entry<String, String> municipio = pendientes.next();
			fila.put("codigo", municipio.getKey());
			fila.put("nombre", municipio.getValue());
			return true;
		});
		when(filas.getString(anyString())).thenAnswer(llamada -> fila.get(llamada.<String>getArgument(0)));

		Map<Integer, String> parametros = new HashMap<>();
		Map<String, String> guardados = new LinkedHashMap<>();
		doAnswer(llamada -> parametros.put(llamada.getArgument(0), llamada.getArgument(1)))
				.when(cambio).setString(anyInt(), anyString());
		doAnswer(llamada -> guardados.put(parametros.get(2), parametros.get(1))).when(cambio).addBatch();

		migracion.migrate(context);

		verify(conexion).prepareStatement("UPDATE municipio SET nombre_natural = ? WHERE codigo = ?");
		verify(cambio).executeBatch();
		verify(conexion, never()).commit();
		verify(conexion, never()).close();
		return guardados;
	}

	private static Map<String, String> municipiosOficiales() throws IOException {
		Map<String, String> municipios = new LinkedHashMap<>();
		try (InputStream sql = V5__rellenar_nombre_natural_municipioTest.class
				.getResourceAsStream("/db/migration/V1__crear_territorios.sql")) {
			for (String linea : new String(sql.readAllBytes(), StandardCharsets.UTF_8).lines().toList()) {
				Matcher insert = INSERT.matcher(linea);
				if (insert.matches()) {
					municipios.put(insert.group(1), insert.group(2).replace("''", "'"));
				}
			}
		}
		return municipios;
	}

}
