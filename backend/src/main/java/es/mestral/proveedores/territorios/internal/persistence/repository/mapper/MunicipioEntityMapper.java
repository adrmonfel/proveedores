package es.mestral.proveedores.territorios.internal.persistence.repository.mapper;

import org.springframework.stereotype.Component;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoMunicipio;
import es.mestral.proveedores.territorios.internal.domain.model.Municipio;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.MunicipioEntity;

@Component
public class MunicipioEntityMapper {

	/** No lee la provincia de la entidad, que puede no estar cargada. */
	public Municipio toModel(MunicipioEntity entity) {
		return new Municipio(new CodigoMunicipio(entity.getCodigo()), entity.getNombre());
	}

}
