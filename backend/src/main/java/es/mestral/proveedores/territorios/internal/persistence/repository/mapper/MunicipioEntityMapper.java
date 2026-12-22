package es.mestral.proveedores.territorios.internal.persistence.repository.mapper;

import org.springframework.stereotype.Component;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoMunicipio;
import es.mestral.proveedores.territorios.internal.domain.model.Municipio;
import es.mestral.proveedores.territorios.internal.domain.model.NombreTerritorial;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.MunicipioEntity;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ProvinciaEntity;

@Component
public class MunicipioEntityMapper {

	/** No lee la provincia de la entidad, que puede no estar cargada. */
	public Municipio toModel(MunicipioEntity entity) {
		return new Municipio(new CodigoMunicipio(entity.getCodigo()), NombreTerritorial.aNatural(entity.getNombre()));
	}

	/**
	 * El nombre natural sale del INE, como en la migración que rellenó los que ya estaban, y no del que se ha escrito,
	 * que puede venir ya en la forma del INE.
	 */
	public MunicipioEntity toEntity(Municipio modelo, ProvinciaEntity provincia) {
		String nombreIne = NombreTerritorial.aIne(modelo.nombre());
		return new MunicipioEntity(modelo.codigo().valor(), nombreIne, NombreTerritorial.aNatural(nombreIne), provincia);
	}

}
