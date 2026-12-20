package es.mestral.proveedores.territorios.internal.persistence.repository.mapper;

import org.springframework.stereotype.Component;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ProvinciaEntity;

@Component
public class ProvinciaEntityMapper {

	public Provincia toModel(ProvinciaEntity entity) {
		return new Provincia(new CodigoProvincia(entity.getCodigo()), entity.getNombre(),
				new CodigoComunidad(entity.getComunidad().getCodigo()));
	}

}
