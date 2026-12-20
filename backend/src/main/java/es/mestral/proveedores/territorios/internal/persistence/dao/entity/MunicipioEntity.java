package es.mestral.proveedores.territorios.internal.persistence.dao.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "municipio")
public class MunicipioEntity {

	@Id
	@Column(length = 5)
	private String codigo;

	@Column(nullable = false, length = 100)
	private String nombre;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "provincia_codigo", nullable = false)
	private ProvinciaEntity provincia;

	/** Lo exige JPA. */
	protected MunicipioEntity() {
	}

	public MunicipioEntity(String codigo, String nombre, ProvinciaEntity provincia) {
		this.codigo = codigo;
		this.nombre = nombre;
		this.provincia = provincia;
	}

	public String getCodigo() {
		return codigo;
	}

	public String getNombre() {
		return nombre;
	}

	public ProvinciaEntity getProvincia() {
		return provincia;
	}

}
