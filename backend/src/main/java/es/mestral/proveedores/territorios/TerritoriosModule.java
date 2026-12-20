package es.mestral.proveedores.territorios;

import java.util.Optional;

import es.mestral.proveedores.territorios.dto.MunicipioResumen;

/** Lo que los demás módulos pueden pedir a este. */
public interface TerritoriosModule {

	/**
	 * Vacío si ningún municipio tiene ese código. Si el código no son cinco cifras, lanza
	 * `InvalidCodigoMunicipioException`, que es una `BusinessException`.
	 */
	Optional<MunicipioResumen> buscarMunicipio(String codigo);

}
