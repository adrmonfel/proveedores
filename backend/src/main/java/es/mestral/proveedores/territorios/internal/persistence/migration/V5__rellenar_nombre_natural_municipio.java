package es.mestral.proveedores.territorios.internal.persistence.migration;

import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.LinkedHashMap;
import java.util.Map;

import org.flywaydb.core.api.migration.BaseJavaMigration;
import org.flywaydb.core.api.migration.Context;
import org.springframework.stereotype.Component;

import es.mestral.proveedores.territorios.internal.domain.model.NombreTerritorial;

/**
 * Rellena el nombre natural de los municipios que ya estaban. Es Java y no SQL para usar la misma conversión que las
 * altas y las ediciones. Al ser un `@Component`, Spring Boot se la da a Flyway, que la ejecuta entre V4 y V6. El número
 * y la descripción salen del nombre de la clase, así que, una vez aplicada, no se le cambia.
 */
@Component
public class V5__rellenar_nombre_natural_municipio extends BaseJavaMigration {

	@Override
	public void migrate(Context context) throws SQLException {
		// La conexión es de Flyway, que también lleva la transacción: aquí no se cierra ni se confirma.
		Map<String, String> nombresIne = new LinkedHashMap<>();
		try (Statement consulta = context.getConnection().createStatement();
				ResultSet filas = consulta.executeQuery("SELECT codigo, nombre FROM municipio ORDER BY codigo")) {
			while (filas.next()) {
				nombresIne.put(filas.getString("codigo"), filas.getString("nombre"));
			}
		}
		try (PreparedStatement cambio = context.getConnection()
				.prepareStatement("UPDATE municipio SET nombre_natural = ? WHERE codigo = ?")) {
			for (Map.Entry<String, String> municipio : nombresIne.entrySet()) {
				cambio.setString(1, NombreTerritorial.aNatural(municipio.getValue()));
				cambio.setString(2, municipio.getKey());
				cambio.addBatch();
			}
			cambio.executeBatch();
		}
	}

}
